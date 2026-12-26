import MarkdownIt, { type StateBlock, type Token } from "markdown-it";

import { type InlineNode, LIST_NUMBER_LIMIT, type ListBlock, type ListItem, type MarkdownBlock } from "../../../../../packages/protocol/markdown.ts";
import { safeMarkdownHref, webLikeHref } from "../../../../../packages/protocol/markdownLinks.ts";
import { inlinePlain } from "../../lib/tableCopy.ts";
import {
  BLOCK_KNOWN_TAGS,
  countTableDelta,
  flattenSectionsToBlocks,
  HIDDEN_TAGS,
  normalizeHtmlInlineSource,
  parseAttributes,
  parseHtmlFragment,
  parsePixelDimension,
  splitDetailsHtml,
  type GithubHtmlTableCell,
  type GithubHtmlTableRow,
  type GithubMarkdownSection,
  type HtmlFragmentContext,
} from "./githubMarkdownHtml.ts";
import { ago } from "./relativeTime.ts";

export type { GithubHtmlTableCell, GithubHtmlTableRow, GithubMarkdownSection };

type Env = { references?: Record<string, unknown> };

const MAX_LEVEL = 33;
const MAX_INLINE_DEPTH = 64;
const MAX_DETAILS_DEPTH = 16;
const TINY_ICON_PX = 32;

const STRONG_TAGS = new Set(["b", "strong"]);
const EM_TAGS = new Set(["i", "em"]);
const DEL_TAGS = new Set(["s", "del", "strike"]);
const CODE_TAGS = new Set(["code", "kbd", "samp", "var", "tt"]);
const RELATIVE_TIME_TAGS = new Set(["relative-time", "time-ago", "time-until"]);
const CELL_BREAK_BLOCKS = new Set(["p", "div", "li", "summary", "h1", "h2", "h3", "h4", "h5", "h6"]);
const ICON_URL_RE = /\.(?:svg|ico)(?:[?#]|$)|\/(?:status|icons?|badges?|avatars?)\b|shields\.io/i;
const TRANSPARENT_INLINE_TAGS = new Set([
  "sup", "sub", "span", "small", "ins", "mark", "u", "font", "abbr", "cite", "q",
  "picture", "source", "time", "label", "nobr", "big", "bdi", "bdo", "dfn", "wbr", "local-time", "g-emoji",
]);
const HTML_ENTITY = /&(?:#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi;
const TAG_RE = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)\/?>$/;

const md = new MarkdownIt("default", { html: true, linkify: true, typographer: false });
md.linkify.set({ fuzzyLink: false, fuzzyEmail: false });
md.validateLink = () => true;
md.normalizeLink = (url) => url;
md.normalizeLinkText = (url) => url;
md.block.ruler.before("table", "too_deep", tooDeep);

function decodeEntities(value: string): string {
  return value.includes("&") ? value.replace(HTML_ENTITY, (entity) => md.utils.unescapeAll(entity)) : value;
}

/** Validates an already entity-decoded URL from HTML attributes or Markdown tokens. */
function safeGithubHref(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return safeMarkdownHref(trimmed) ?? webLikeHref(trimmed);
}

function tooDeep(state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean {
  if (state.level < MAX_LEVEL) return false;
  if (silent) return true;
  let next = startLine;
  const lines: string[] = [];
  while (next < endLine && !state.isEmpty(next) && (next === startLine || state.sCount[next]! >= state.blkIndent)) {
    lines.push(state.src.slice(state.bMarks[next]! + state.tShift[next]!, state.eMarks[next]));
    next += 1;
  }
  const token = state.push("too_deep", "", 0);
  token.content = lines.join("\n");
  token.map = [startLine, next];
  state.line = next;
  return true;
}

function isLikelyIcon(src: string, width?: number, height?: number): boolean {
  if ((width !== undefined && width > TINY_ICON_PX) || (height !== undefined && height > TINY_ICON_PX)) return false;
  if ((width !== undefined && width <= TINY_ICON_PX) || (height !== undefined && height <= TINY_ICON_PX)) return true;
  return ICON_URL_RE.test(src);
}

function hasVisibleInline(nodes: readonly InlineNode[]): boolean {
  for (const node of nodes) {
    if (node.type === "text") { if (node.value.trim() !== "") return true; }
    else if (node.type === "code" || node.type === "math") { if (node.value !== "") return true; }
    else if (node.type === "image") { if (node.alt.trim() !== "") return true; }
    else if (hasVisibleInline(node.children)) return true;
  }
  return false;
}

function dedupeImageLinks(nodes: InlineNode[], imageLinks: WeakSet<InlineNode>): InlineNode[] {
  const out: InlineNode[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i]!;
    if (imageLinks.has(node) && node.type === "link") {
      const label = inlinePlain(node.children).trim().toLowerCase();
      const next = nodes[i + 1];
      const afterSpace = next?.type === "text" && /^[ \t]+$/.test(next.value) ? nodes[i + 2] : undefined;
      const sibling = afterSpace ?? next;
      if (label !== "" && sibling?.type === "link" && !imageLinks.has(sibling) && inlinePlain(sibling.children).trim().toLowerCase() === label) {
        if (afterSpace !== undefined) i += 1;
        continue;
      }
    }
    if (node.type === "strong" || node.type === "em" || node.type === "del") {
      out.push({ ...node, children: dedupeImageLinks(node.children, imageLinks) });
    } else {
      out.push(node);
    }
  }
  return out;
}

function trimEdgeSpaces(nodes: InlineNode[], trimNewlines = false): InlineNode[] {
  const out = [...nodes];
  const lead = trimNewlines ? /^[ \t\n]+/ : /^[ \t]+/;
  const trail = trimNewlines ? /[ \t\n]+$/ : /[ \t]+$/;
  while (out[0]?.type === "text") {
    const trimmed = out[0].value.replace(lead, "");
    if (trimmed === "") out.shift();
    else { out[0] = { type: "text", value: trimmed }; break; }
  }
  while (out.at(-1)?.type === "text") {
    const last = out.at(-1) as Extract<InlineNode, { type: "text" }>;
    const trimmed = last.value.replace(trail, "");
    if (trimmed === "") out.pop();
    else { out[out.length - 1] = { type: "text", value: trimmed }; break; }
  }
  if (!trimNewlines) return out;
  return out.map((node) => node.type === "text" && node.value.includes("\n")
    ? { type: "text", value: node.value.replace(/[ \t]*\n[ \t]*/g, "\n") }
    : node);
}

type InlineHolder =
  | { kind: "strong" | "em" | "del" | "code"; tag: string; children: InlineNode[] }
  | { kind: "relative-time"; tag: string; datetime: string | undefined; children: InlineNode[] }
  | { kind: "link"; tag: string; href: string | null; title: string | null; children: InlineNode[]; hasFallbackImage?: boolean };

const MD_HOLDERS: Record<string, "strong" | "em" | "del"> = { strong_open: "strong", em_open: "em", s_open: "del" };

function codeChildren(nodes: InlineNode[]): InlineNode[] {
  if (nodes.every((node) => node.type === "text" || node.type === "code")) {
    const value = nodes.map((node) => node.type === "text" || node.type === "code" ? node.value : "").join("");
    return value === "" ? [] : [{ type: "code", value }];
  }
  return nodes.map((node): InlineNode => node.type === "link" ? { ...node, children: codeChildren(node.children) } : node);
}

function readInlineLines(tokens: Token[], imageLabel: string, inCell: boolean): InlineNode[][] {
  const lines: InlineNode[][] = [[]];
  const holders: InlineHolder[] = [];
  const openCount = new Map<string, number>();
  const imageLinks = new WeakSet<InlineNode>();
  let hiddenTag: string | null = null;

  const inc = (tag: string, delta: number): void => { openCount.set(tag, (openCount.get(tag) ?? 0) + delta); };
  const insideLink = (): boolean => holders.some((holder) => holder.kind === "link");

  const push = (...nodes: InlineNode[]): void => {
    const into = holders.at(-1)?.children ?? lines.at(-1)!;
    for (const node of nodes) {
      if (node.type === "text" && node.value === "") continue;
      if (node.type === "link" && insideLink()) { push(...node.children); continue; }
      const last = into.at(-1);
      if (node.type === "text" && last?.type === "text") into[into.length - 1] = { type: "text", value: last.value + node.value };
      else into.push(node);
    }
  };

  const openHolder = (holder: InlineHolder): void => {
    if (holders.length >= MAX_INLINE_DEPTH) return;
    holders.push(holder);
    inc(holder.tag, 1);
  };

  const emitClosed = (holder: InlineHolder, matched = false): void => {
    if (holder.kind === "relative-time") {
      // An implicit close may include prose after an unclosed opener, so keep its children.
      if (matched && holder.datetime !== undefined) push({ type: "text", value: ago(holder.datetime) });
      else for (const child of holder.children) push(child);
      return;
    }
    if (holder.kind === "code") { if (holder.children.length > 0) push(...codeChildren(holder.children)); return; }
    if (holder.kind !== "link") {
      if (holder.children.length > 0 && hasVisibleInline(holder.children)) push({ type: holder.kind, children: holder.children });
      return;
    }
    const trimmed = trimEdgeSpaces(holder.children);
    const children: InlineNode[] = hasVisibleInline(trimmed)
      ? trimmed
      : holder.hasFallbackImage
        ? [{ type: "text", value: imageLabel }]
        : [];
    if (children.length === 0) return;
    if (holder.href === null || insideLink()) push(...children);
    else push(holder.title ? { type: "link", href: holder.href, title: holder.title, children } : { type: "link", href: holder.href, children });
  };

  const closeTag = (tag: string): void => {
    if ((openCount.get(tag) ?? 0) <= 0) return;
    let at = holders.length - 1;
    while (at >= 0 && holders[at]!.tag !== tag) at -= 1;
    if (at < 0) return;
    while (holders.length > at) {
      const holder = holders.pop()!;
      inc(holder.tag, -1);
      emitClosed(holder, holders.length === at);
    }
  };

  const lineBreak = (): void => {
    // A timestamp can replace its fallback across line breaks, but only once its closing tag is seen.
    if (inCell || holders.some((holder) => holder.kind === "relative-time" && holder.datetime !== undefined)) {
      push({ type: "text", value: "\n" });
      return;
    }
    const reopened: InlineHolder[] = holders.map((holder) => holder.kind === "link"
      ? { kind: "link", tag: holder.tag, href: holder.href, title: holder.title, children: [] }
      : { ...holder, children: [] });
    while (holders.length > 0) {
      const holder = holders.pop()!;
      inc(holder.tag, -1);
      emitClosed(holder);
    }
    lines.push([]);
    for (const holder of reopened) openHolder(holder);
  };

  const pushImage = (src: string, alt: string, width?: number, height?: number): void => {
    const label = alt.trim();
    const tiny = (width !== undefined && width <= TINY_ICON_PX) || (height !== undefined && height <= TINY_ICON_PX);
    let linkHolder: Extract<InlineHolder, { kind: "link" }> | undefined;
    for (let i = holders.length - 1; i >= 0; i -= 1) {
      const candidate = holders[i]!;
      if (candidate.kind === "link") { linkHolder = candidate; break; }
    }
    if (linkHolder !== undefined) {
      if (label !== "") push({ type: "text", value: label });
      else if (!tiny) linkHolder.hasFallbackImage = true;
      return;
    }
    if (label === "" && tiny) return;
    const href = safeGithubHref(src);
    if (href === null) { if (label !== "") push({ type: "text", value: label }); return; }
    const link: InlineNode = { type: "link", href, children: [{ type: "text", value: label || imageLabel }] };
    if (label !== "" && isLikelyIcon(src, width, height)) imageLinks.add(link);
    push(link);
  };

  const handleHtmlInline = (raw: string): void => {
    if (raw.startsWith("<!--")) return;
    const match = TAG_RE.exec(raw);
    if (match === null) { if (hiddenTag === null) push({ type: "text", value: raw }); return; }
    const closing = match[1] === "/";
    const name = match[2]!.toLowerCase();
    const rawAttrs = match[3] ?? "";
    const selfClosing = raw.endsWith("/>");
    if (hiddenTag !== null) { if (closing && name === hiddenTag) hiddenTag = null; return; }
    if (HIDDEN_TAGS.has(name)) { if (!closing && !selfClosing) hiddenTag = name; return; }
    if (name === "br") { lineBreak(); return; }
    if (name === "img") {
      if (closing) return;
      const attrs = parseAttributes(rawAttrs, decodeEntities);
      pushImage(attrs.get("src") ?? "", attrs.get("alt") ?? "", parsePixelDimension(attrs.get("width")), parsePixelDimension(attrs.get("height")));
      return;
    }
    if (name === "input") {
      if (closing) return;
      const attrs = parseAttributes(rawAttrs, decodeEntities);
      if (attrs.get("type")?.toLowerCase() === "checkbox") push({ type: "text", value: attrs.has("checked") ? "☑" : "☐" });
      return;
    }
    if (name === "a") {
      if (closing) { closeTag("html:a"); return; }
      if (selfClosing) return;
      const attrs = parseAttributes(rawAttrs, decodeEntities);
      openHolder({ kind: "link", tag: "html:a", href: safeGithubHref(attrs.get("href")), title: attrs.get("title") || null, children: [] });
      return;
    }
    const kind = STRONG_TAGS.has(name) ? "strong" : EM_TAGS.has(name) ? "em" : DEL_TAGS.has(name) ? "del" : CODE_TAGS.has(name) ? "code" : null;
    if (kind !== null) {
      if (closing) closeTag(`html:${name}`);
      else if (!selfClosing) openHolder({ kind, tag: `html:${name}`, children: [] });
      return;
    }
    if (RELATIVE_TIME_TAGS.has(name)) {
      const tag = `html:${name}`;
      if (closing) { closeTag(tag); return; }
      const datetime = parseAttributes(rawAttrs, decodeEntities).get("datetime");
      const validDatetime = datetime !== undefined && Number.isFinite(Date.parse(datetime)) ? datetime : undefined;
      const holder: InlineHolder = { kind: "relative-time", tag, datetime: validDatetime, children: [] };
      if (selfClosing) emitClosed(holder, true);
      else openHolder(holder);
      return;
    }
    if (inCell && closing && CELL_BREAK_BLOCKS.has(name)) { lineBreak(); return; }
    if (TRANSPARENT_INLINE_TAGS.has(name) || BLOCK_KNOWN_TAGS.has(name)) return;
    push({ type: "text", value: raw });
  };

  for (const token of tokens) {
    if (hiddenTag !== null) {
      if (token.type === "html_inline") handleHtmlInline(token.content);
      continue;
    }
    switch (token.type) {
      case "softbreak": if (inCell) push({ type: "text", value: " " }); else lineBreak(); break;
      case "hardbreak": lineBreak(); break;
      case "code_inline": push({ type: "code", value: token.content }); break;
      case "strong_open": case "em_open": case "s_open": openHolder({ kind: MD_HOLDERS[token.type]!, tag: `md:${token.type}`, children: [] }); break;
      case "link_open": openHolder({ kind: "link", tag: "md:link_open", href: safeGithubHref(token.attrGet("href") ?? undefined), title: token.attrGet("title"), children: [] }); break;
      case "strong_close": closeTag("md:strong_open"); break;
      case "em_close": closeTag("md:em_open"); break;
      case "s_close": closeTag("md:s_open"); break;
      case "link_close": closeTag("md:link_open"); break;
      case "image": {
        const label = inlinePlain(joinLines(readInlineLines(token.children ?? [], imageLabel, inCell)));
        pushImage(token.attrGet("src") ?? "", label || token.content);
        break;
      }
      case "html_inline": handleHtmlInline(token.content); break;
      default: push({ type: "text", value: token.content });
    }
  }
  while (holders.length > 0) { const holder = holders.pop()!; inc(holder.tag, -1); emitClosed(holder); }
  return lines.map((line) => trimEdgeSpaces(dedupeImageLinks(line, imageLinks), inCell));
}

function joinLines(lines: InlineNode[][]): InlineNode[] {
  return lines.flatMap((line, at) => (at === 0 ? line : [{ type: "text", value: " " } as InlineNode, ...line]));
}

function taskItem(content: InlineNode[]): ListItem {
  const head = content[0];
  if (head?.type === "text") {
    const task = /^\[([ xX])\](\s+|$)/.exec(head.value);
    if (task !== null && (task[2] !== "" || content.length === 1)) {
      const value = head.value.slice(task[0].length);
      return { content: value === "" ? content.slice(1) : [{ type: "text", value }, ...content.slice(1)], checked: task[1] !== " " };
    }
    if (head.value.startsWith("☑") || head.value.startsWith("☐")) {
      const checked = head.value.startsWith("☑");
      const value = head.value.slice(1).replace(/^\s+/, "");
      return { content: value === "" ? content.slice(1) : [{ type: "text", value }, ...content.slice(1)], checked };
    }
  }
  return { content };
}

function makeFragmentContext(env: Env, imageLabel: string): HtmlFragmentContext {
  return {
    parseInline: (source, inCell) => readInlineLines(md.parseInline(source, env)[0]?.children ?? [], imageLabel, inCell),
    decodeEntities,
    taskItem,
    hasVisibleInline,
    joinLines,
    trimEdgeSpaces,
  };
}

function readList(tokens: Token[], cursor: { at: number }, open: Token, env: Env, imageLabel: string, sourceLines: readonly string[], depth: number): ListBlock {
  const ordered = open.type === "ordered_list_open";
  const start = ordered ? Number(open.attrGet("start") ?? 1) : 1;
  const block: ListBlock = { type: "list", ordered, ...(ordered && start !== 1 ? { start } : {}), items: [] };
  const numbers: number[] = [];
  while (tokens[cursor.at]?.type === "list_item_open") {
    const item = tokens[cursor.at++]!;
    if (ordered) numbers.push(Number(item.info));
    const inner = flattenSectionsToBlocks(readSections(tokens, cursor, "list_item_close", env, imageLabel, sourceLines, depth + 1));
    const first = inner[0];
    const content = first?.type === "paragraph" ? joinLines(first.lines) : [];
    const rest = first?.type === "paragraph" ? inner.slice(1) : inner;
    block.items.push({ ...taskItem(content), ...(rest.length > 0 ? { blocks: rest } : {}) });
  }
  cursor.at += 1;
  const counts = numbers.every((written, at) => written === start + at);
  const lazy = numbers.length > 1 && numbers[1] === start;
  const drawable = numbers.every((written) => written <= LIST_NUMBER_LIMIT);
  if (!counts && !lazy && drawable) block.items.forEach((item, at) => { item.number = numbers[at]!; });
  return block;
}

function readPipeTable(tokens: Token[], cursor: { at: number }, imageLabel: string): MarkdownBlock {
  const header: InlineNode[][] = [];
  const rows: InlineNode[][][] = [];
  let row: InlineNode[][] | null = null;
  let head = false;
  while (cursor.at < tokens.length) {
    const token = tokens[cursor.at++]!;
    if (token.type === "table_close") break;
    if (token.type === "thead_open") head = true;
    else if (token.type === "thead_close") head = false;
    else if (token.type === "tr_open") row = head ? header : [];
    else if (token.type === "tr_close" && row !== null && !head) rows.push(row);
    else if (token.type === "inline" && row !== null) row.push(joinLines(readInlineLines(token.children ?? [], imageLabel, true)));
  }
  return { type: "table", header, rows };
}

interface DetailsFrame {
  open: boolean;
  summary: InlineNode[] | null;
  sections: GithubMarkdownSection[];
  blocks: MarkdownBlock[];
}

function readSections(
  tokens: Token[],
  cursor: { at: number },
  closing: string | null,
  env: Env,
  imageLabel: string,
  sourceLines: readonly string[],
  depth: number,
): GithubMarkdownSection[] {
  const ctx = makeFragmentContext(env, imageLabel);
  const stack: DetailsFrame[] = [{ open: true, summary: null, sections: [], blocks: [] }];
  const current = (): DetailsFrame => stack.at(-1)!;
  const addBlock = (block: MarkdownBlock): void => { current().blocks.push(block); };
  const addSection = (section: GithubMarkdownSection): void => {
    const frame = current();
    if (section.type === "blocks") frame.blocks.push(...section.blocks);
    else {
      if (frame.blocks.length > 0) frame.sections.push({ type: "blocks", blocks: frame.blocks.splice(0) });
      frame.sections.push(section);
    }
  };
  let unclosedTablePast = -1;

  const closeDetailsFrame = (): void => {
    if (stack.length <= 1) return;
    const frame = stack.pop()!;
    if (frame.blocks.length > 0) frame.sections.push({ type: "blocks", blocks: frame.blocks.splice(0) });
    if (frame.summary !== null || frame.sections.length > 0) {
      addSection({ type: "details", open: frame.open, summary: frame.summary, body: frame.sections });
    }
  };

  while (cursor.at < tokens.length) {
    const token = tokens[cursor.at++]!;
    if (token.type === closing) break;
    switch (token.type) {
      case "heading_open": {
        const content = joinLines(readInlineLines(tokens[cursor.at++]!.children ?? [], imageLabel, false));
        cursor.at += 1;
        addBlock({ type: "heading", level: Number(token.tag.slice(1)) as 1 | 2 | 3 | 4 | 5 | 6, content });
        break;
      }
      case "paragraph_open": {
        const lines = readInlineLines(tokens[cursor.at++]!.children ?? [], imageLabel, false).filter((line) => line.length > 0);
        cursor.at += 1;
        if (lines.length > 0) addBlock({ type: "paragraph", lines });
        break;
      }
      case "blockquote_open": {
        const blocks = flattenSectionsToBlocks(readSections(tokens, cursor, "blockquote_close", env, imageLabel, sourceLines, depth + 1));
        if (blocks.length > 0) addBlock({ type: "blockquote", blocks });
        break;
      }
      case "bullet_list_open": case "ordered_list_open": addBlock(readList(tokens, cursor, token, env, imageLabel, sourceLines, depth)); break;
      case "table_open": addBlock(readPipeTable(tokens, cursor, imageLabel)); break;
      case "fence": addBlock({ type: "code", language: /^[^`]*/.exec(token.info.trim())?.[0].trim() ?? "", value: token.content.replace(/\n$/, "") }); break;
      case "code_block": addBlock({ type: "code", language: "", value: token.content.replace(/\n$/, "") }); break;
      case "hr": addBlock({ type: "hr" }); break;
      case "too_deep": addBlock({ type: "paragraph", lines: token.content.replace(/\n+$/, "").split("\n").map((line) => [{ type: "text", value: line }]) }); break;
      case "html_block": {
        let htmlSource = token.content;
        let tableBalance = cursor.at > unclosedTablePast ? countTableDelta(htmlSource) : 0;
        if (tableBalance > 0 && token.map !== null) {
          let look = cursor.at;
          let closeEndLine: number | null = null;
          while (look < tokens.length && tokens[look]!.type !== closing && tableBalance > 0) {
            const candidate = tokens[look]!;
            if (candidate.type === "html_block") {
              tableBalance += countTableDelta(candidate.content);
              if (tableBalance <= 0 && candidate.map !== null) closeEndLine = candidate.map[1];
            }
            look += 1;
          }
          if (closeEndLine !== null) { htmlSource = sourceLines.slice(token.map[0], closeEndLine).join("\n"); cursor.at = look; }
          else unclosedTablePast = look;
        }
        const { ops, split } = splitDetailsHtml(htmlSource, decodeEntities);
        for (const op of ops) {
          if (op.kind === "details_open") {
            if (stack.length - 1 + depth < MAX_DETAILS_DEPTH) stack.push({ open: op.open, summary: null, sections: [], blocks: [] });
          } else if (op.kind === "summary") {
            const summaryNodes = joinLines(ctx.parseInline(normalizeHtmlInlineSource(op.raw), false));
            const frame = current();
            if (stack.length > 1 && frame.summary === null) frame.summary = hasVisibleInline(summaryNodes) ? summaryNodes : null;
            else if (hasVisibleInline(summaryNodes)) addBlock({ type: "paragraph", lines: [[{ type: "strong", children: summaryNodes }]] });
          } else if (op.kind === "details_close") {
            closeDetailsFrame();
          } else if (split && depth < MAX_DETAILS_DEPTH) {
            const innerLines = op.raw.replace(/\r\n?/g, "\n");
            const innerEnv: Env = env.references ? { references: env.references } : {};
            for (const section of readSections(md.parse(innerLines, innerEnv), { at: 0 }, null, innerEnv, imageLabel, innerLines.split("\n"), depth + 1)) addSection(section);
          } else {
            for (const section of parseHtmlFragment(op.raw, ctx, depth)) addSection(section);
          }
        }
        break;
      }
    }
  }

  while (stack.length > 1) closeDetailsFrame();
  const root = stack[0]!;
  if (root.blocks.length > 0) root.sections.push({ type: "blocks", blocks: root.blocks.splice(0) });
  return root.sections;
}

/** Parses GitHub PR descriptions and comments with CommonMark references, inline HTML, HTML tables, and `<details>` folds. */
export function parseGithubMarkdown(source: string, imageLabel = "Image"): GithubMarkdownSection[] {
  const normalized = source.replace(/\r\n?/g, "\n");
  const env: Env = {};
  return readSections(md.parse(normalized, env), { at: 0 }, null, env, imageLabel, normalized.split("\n"), 0);
}
