import type { InlineNode, ListBlock, ListItem, MarkdownBlock } from "../../../../../packages/protocol/markdown.ts";
import { LIST_NUMBER_LIMIT } from "../../../../../packages/protocol/markdown.ts";

export interface GithubHtmlTableCell {
  header: boolean;
  align?: "left" | "center" | "right";
  colSpan?: number;
  rowSpan?: number;
  content: InlineNode[];
}

export interface GithubHtmlTableRow {
  head: boolean;
  cells: GithubHtmlTableCell[];
}

export type GithubMarkdownSection =
  | { type: "blocks"; blocks: MarkdownBlock[] }
  | { type: "details"; open: boolean; summary: InlineNode[] | null; body: GithubMarkdownSection[] }
  | { type: "html_table"; rows: GithubHtmlTableRow[] };

export type HtmlDetailsOp =
  | { kind: "details_open"; open: boolean }
  | { kind: "summary"; raw: string }
  | { kind: "details_close" }
  | { kind: "html"; raw: string };

export interface HtmlFragmentContext {
  parseInline: (this: void, source: string, inCell: boolean) => InlineNode[][];
  decodeEntities: (this: void, value: string) => string;
  taskItem: (this: void, content: InlineNode[]) => ListItem;
  hasVisibleInline: (this: void, nodes: readonly InlineNode[]) => boolean;
  joinLines: (this: void, lines: InlineNode[][]) => InlineNode[];
  trimEdgeSpaces: (this: void, nodes: InlineNode[], trimNewlines?: boolean) => InlineNode[];
}

export const HIDDEN_TAGS = new Set([
  "script", "style", "template", "noscript", "iframe", "object", "svg", "math", "select", "textarea", "title",
]);

export const BLOCK_KNOWN_TAGS = new Set([
  "p", "div", "center", "section", "article", "header", "footer", "main", "nav", "aside",
  "figure", "figcaption", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "ul", "ol", "li",
  "dl", "dt", "dd", "pre", "hr", "details", "summary", "table", "thead", "tbody", "tfoot",
  "tr", "th", "td", "caption", "colgroup", "col", "input", "a", "img", "br",
]);

const MAX_SPAN = 100;
const MAX_HTML_DEPTH = 16;
const ATTR_RE = /([a-zA-Z][a-zA-Z0-9:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const STICKY_TAG_HEAD = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)(?=[\s/>]|$)/y;

export interface ScannedTag {
  name: string;
  closing: boolean;
  selfClosing: boolean;
  attrsRaw: string;
  start: number;
  end: number;
}

/** Finds the end index (`>` exclusive) of an HTML tag starting at `start`, respecting quoted attributes. */
function findTagEnd(html: string, start: number): number {
  let quote = "";
  for (let i = start + 1; i < html.length; i += 1) {
    const ch = html[i]!;
    if (quote !== "") { if (ch === quote) quote = ""; continue; }
    if (ch === "\"" || ch === "'") quote = ch;
    else if (ch === ">") return i + 1;
  }
  return -1;
}

/** Single-pass O(N) HTML tag scanner over `html`. */
function scanTags(html: string): ScannedTag[] {
  const tags: ScannedTag[] = [];
  let at = 0;
  while (at < html.length) {
    const next = html.indexOf("<", at);
    if (next < 0) break;
    if (html.startsWith("<!--", next)) {
      const end = html.indexOf("-->", next + 4);
      at = end < 0 ? html.length : end + 3;
      continue;
    }
    STICKY_TAG_HEAD.lastIndex = next;
    const match = STICKY_TAG_HEAD.exec(html);
    if (match === null) { at = next + 1; continue; }
    const end = findTagEnd(html, next);
    if (end < 0) break;
    const selfClosing = html[end - 2] === "/";
    tags.push({
      name: match[2]!.toLowerCase(),
      closing: match[1] === "/",
      selfClosing,
      attrsRaw: html.slice(next + match[0].length, selfClosing ? end - 2 : end - 1),
      start: next,
      end,
    });
    at = end;
  }
  return tags;
}

export function parseAttributes(raw: string, decode: (value: string) => string): Map<string, string> {
  const attrs = new Map<string, string>();
  ATTR_RE.lastIndex = 0;
  for (let match = ATTR_RE.exec(raw); match !== null; match = ATTR_RE.exec(raw)) {
    const name = match[1]!.toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!attrs.has(name)) attrs.set(name, decode(value));
  }
  return attrs;
}

export function parsePixelDimension(value: string | undefined, max = 10000): number | undefined {
  if (!value) return undefined;
  const match = /^\s*(\d+)(?:px)?\s*$/i.exec(value);
  if (match === null) return undefined;
  const parsed = Number.parseInt(match[1]!, 10);
  return parsed > 0 ? Math.min(parsed, max) : undefined;
}

export function parsePositiveInt(value: string | undefined, max = 10000): number | undefined {
  if (!value) return undefined;
  const match = /^\s*(\d+)/.exec(value);
  if (match === null) return undefined;
  const parsed = Number.parseInt(match[1]!, 10);
  return parsed > 0 ? Math.min(parsed, max) : undefined;
}

function parseAlign(value: string | undefined): "left" | "center" | "right" | undefined {
  const lowered = value?.trim().toLowerCase();
  return lowered === "left" || lowered === "center" || lowered === "right" ? lowered : undefined;
}

export function normalizeHtmlInlineSource(html: string): string {
  return html.replace(/\r\n?/g, "\n").replace(/[ \t]*\n[ \t]*/g, " ").trim();
}

/** Strips HTML comments and hidden tags (`<script>`, `<style>`, etc.) while preserving `<pre>` content. */
export function stripCommentsAndHidden(html: string): string {
  if (!html.includes("<")) return html;
  let out = "";
  let at = 0;
  const low = html.toLowerCase();
  while (at < html.length) {
    const next = html.indexOf("<", at);
    if (next < 0) { out += html.slice(at); break; }
    out += html.slice(at, next);
    if (low.startsWith("<!--", next)) {
      const end = low.indexOf("-->", next + 4);
      at = end < 0 ? html.length : end + 3;
      continue;
    }
    STICKY_TAG_HEAD.lastIndex = next;
    const match = STICKY_TAG_HEAD.exec(html);
    const name = match && match[1] === "" ? match[2]!.toLowerCase() : null;
    if (name === "pre") {
      const close = low.indexOf("</pre", next + 4);
      const end = close < 0 ? html.length : (low.indexOf(">", close) + 1 || html.length);
      out += html.slice(next, end);
      at = end;
      continue;
    }
    if (name && HIDDEN_TAGS.has(name)) {
      const tagEnd = findTagEnd(html, next);
      if (tagEnd < 0) break;
      if (html[tagEnd - 2] === "/") { at = tagEnd; continue; }
      const close = low.indexOf(`</${name}`, tagEnd);
      at = close < 0 ? html.length : (low.indexOf(">", close) + 1 || html.length);
      continue;
    }
    out += "<";
    at = next + 1;
  }
  return out;
}

export function countTableDelta(html: string): number {
  const cleaned = stripCommentsAndHidden(html);
  let delta = 0;
  for (const tag of scanTags(cleaned)) {
    if (tag.name !== "table") continue;
    if (tag.closing) delta -= 1;
    else if (!tag.selfClosing) delta += 1;
  }
  return delta;
}

export function splitDetailsHtml(raw: string, decode: (value: string) => string): { ops: HtmlDetailsOp[]; split: boolean } {
  const cleaned = stripCommentsAndHidden(raw);
  const low = cleaned.toLowerCase();
  if (!low.includes("<details") && !low.includes("</details") && !low.includes("<summary") && !low.includes("</summary")) {
    return { ops: cleaned.trim() ? [{ kind: "html", raw: cleaned }] : [], split: false };
  }
  const tags = scanTags(cleaned);
  const ops: HtmlDetailsOp[] = [];
  let chunkStart = 0;
  let split = false;
  const flush = (end: number): void => {
    const slice = cleaned.slice(chunkStart, end);
    if (slice.trim() !== "") ops.push({ kind: "html", raw: slice });
  };

  for (let i = 0; i < tags.length; i += 1) {
    const tag = tags[i]!;
    if ((tag.name === "pre" || tag.name === "table") && !tag.closing && !tag.selfClosing) {
      const closeIndex = findMatchingTagIndex(tags, i);
      if (closeIndex >= 0) { i = closeIndex; continue; }
      if (tag.name === "pre") break;
      continue;
    }
    if (tag.name !== "details" && tag.name !== "summary") continue;
    split = true;
    flush(tag.start);
    if (tag.name === "details") {
      if (tag.closing) ops.push({ kind: "details_close" });
      else ops.push({ kind: "details_open", open: parseAttributes(tag.attrsRaw, decode).has("open") });
      chunkStart = tag.end;
      continue;
    }
    if (tag.closing) { chunkStart = tag.end; continue; }
    let closeIndex = i + 1;
    while (closeIndex < tags.length && !(tags[closeIndex]!.name === "summary" && tags[closeIndex]!.closing)) closeIndex += 1;
    if (closeIndex >= tags.length) {
      ops.push({ kind: "summary", raw: cleaned.slice(tag.end) });
      chunkStart = cleaned.length;
      break;
    }
    ops.push({ kind: "summary", raw: cleaned.slice(tag.end, tags[closeIndex]!.start) });
    chunkStart = tags[closeIndex]!.end;
    i = closeIndex;
  }
  flush(cleaned.length);
  return { ops, split };
}

type HtmlTableResult = Extract<MarkdownBlock, { type: "table" }> | Extract<GithubMarkdownSection, { type: "html_table" }> | null;

function parseHtmlTable(raw: string, ctx: HtmlFragmentContext): HtmlTableResult {
  const rows: GithubHtmlTableRow[] = [];
  let inHead = false;
  let currentRow: GithubHtmlTableRow | null = null;
  let activeCell: { header: boolean; align?: "left" | "center" | "right" | undefined; colSpan?: number | undefined; rowSpan?: number | undefined; start: number } | null = null;
  let nestedTables = 0;

  const closeCell = (end: number): void => {
    if (activeCell === null || currentRow === null) return;
    const inner = normalizeHtmlInlineSource(raw.slice(activeCell.start, end));
    const content = ctx.trimEdgeSpaces(ctx.joinLines(ctx.parseInline(inner, true)), true);
    currentRow.cells.push({
      header: activeCell.header,
      ...(activeCell.align ? { align: activeCell.align } : {}),
      ...(activeCell.colSpan && activeCell.colSpan > 1 ? { colSpan: activeCell.colSpan } : {}),
      ...(activeCell.rowSpan && activeCell.rowSpan > 1 ? { rowSpan: activeCell.rowSpan } : {}),
      content,
    });
    activeCell = null;
  };

  for (const tag of scanTags(raw)) {
    if (tag.name === "table") {
      if (!tag.closing && !tag.selfClosing) nestedTables += 1;
      else if (tag.closing && nestedTables > 0) nestedTables -= 1;
      continue;
    }
    if (nestedTables > 1) continue;
    if (tag.name === "thead") { inHead = !tag.closing; continue; }
    if (tag.name === "tbody" || tag.name === "tfoot") { if (!tag.closing) inHead = false; continue; }
    if (tag.name === "tr") {
      closeCell(tag.start);
      if (!tag.closing) { currentRow = { head: inHead, cells: [] }; rows.push(currentRow); }
      else currentRow = null;
      continue;
    }
    if (tag.name === "th" || tag.name === "td") {
      closeCell(tag.start);
      if (tag.closing) continue;
      if (currentRow === null) { currentRow = { head: inHead, cells: [] }; rows.push(currentRow); }
      const attrs = parseAttributes(tag.attrsRaw, ctx.decodeEntities);
      activeCell = {
        header: tag.name === "th",
        align: parseAlign(attrs.get("align")),
        colSpan: parsePositiveInt(attrs.get("colspan"), MAX_SPAN),
        rowSpan: parsePositiveInt(attrs.get("rowspan"), MAX_SPAN),
        start: tag.end,
      };
    }
  }
  closeCell(raw.length);

  const nonEmpty = rows.filter((row) => row.cells.length > 0);
  if (nonEmpty.length === 0) return null;
  const hasSpans = nonEmpty.some((row) => row.cells.some((cell) => (cell.colSpan ?? 1) > 1 || (cell.rowSpan ?? 1) > 1));
  const first = nonEmpty[0]!;
  const hasHeader = first.head || first.cells.every((cell) => cell.header);
  const bodyRows = nonEmpty.slice(1);
  if (!hasSpans && hasHeader && bodyRows.every((row) => !row.head && row.cells.length === first.cells.length)) {
    const header = first.cells.map((cell) => cell.content);
    const width = header.length;
    return { type: "table", header, rows: bodyRows.map((row) => Array.from({ length: width }, (_, index) => row.cells[index]?.content ?? [])) };
  }
  return { type: "html_table", rows: nonEmpty };
}

function parseHtmlList(raw: string, ordered: boolean, start: number | undefined, ctx: HtmlFragmentContext): ListBlock | null {
  const items: ListItem[] = [];
  let itemStart: number | null = null;
  let depth = 0;

  const closeItem = (end: number): void => {
    if (itemStart === null) return;
    const content = ctx.joinLines(ctx.parseInline(normalizeHtmlInlineSource(raw.slice(itemStart, end)), false));
    if (ctx.hasVisibleInline(content)) items.push(ctx.taskItem(content));
    itemStart = null;
  };

  for (const tag of scanTags(raw)) {
    if (tag.name === "ul" || tag.name === "ol") {
      if (!tag.closing && !tag.selfClosing) depth += 1;
      else if (tag.closing && depth > 0) depth -= 1;
      continue;
    }
    if (depth === 1 && tag.name === "li") {
      closeItem(tag.start);
      if (!tag.closing) itemStart = tag.end;
    }
  }
  closeItem(raw.length);
  return items.length === 0 ? null : { type: "list", ordered, ...(ordered && start !== undefined && start > 1 && start <= LIST_NUMBER_LIMIT ? { start } : {}), items };
}

function findMatchingTagIndex(tags: readonly ScannedTag[], openIndex: number): number {
  const name = tags[openIndex]!.name;
  let depth = 1;
  for (let i = openIndex + 1; i < tags.length; i += 1) {
    const tag = tags[i]!;
    if (tag.name !== name) continue;
    if (tag.closing) { depth -= 1; if (depth === 0) return i; }
    else if (!tag.selfClosing) depth += 1;
  }
  return -1;
}

export function flattenSectionsToBlocks(sections: readonly GithubMarkdownSection[]): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  for (const section of sections) {
    if (section.type === "blocks") {
      blocks.push(...section.blocks);
    } else if (section.type === "details") {
      if (section.summary && section.summary.length > 0) blocks.push({ type: "paragraph", lines: [[{ type: "strong", children: section.summary }]] });
      blocks.push(...flattenSectionsToBlocks(section.body));
    } else if (section.rows.length > 0) {
      const width = section.rows.reduce((max, row) => Math.max(max, row.cells.length), 0);
      const header = Array.from({ length: width }, (_, index) => section.rows[0]!.cells[index]?.content ?? []);
      blocks.push({ type: "table", header, rows: section.rows.slice(1).map((row) => Array.from({ length: width }, (_, index) => row.cells[index]?.content ?? [])) });
    }
  }
  return blocks;
}

export function parseHtmlFragment(raw: string, ctx: HtmlFragmentContext, depth: number): GithubMarkdownSection[] {
  const cleaned = stripCommentsAndHidden(raw);
  if (cleaned.trim() === "") return [];
  const tags = scanTags(cleaned);
  const sections: GithubMarkdownSection[] = [];
  const pendingBlocks: MarkdownBlock[] = [];
  const aligns: Array<"center" | undefined> = [];
  let inlineStart = 0;

  const flushBlocks = (): void => { if (pendingBlocks.length > 0) sections.push({ type: "blocks", blocks: pendingBlocks.splice(0) }); };
  const pushSection = (section: GithubMarkdownSection): void => {
    if (section.type === "blocks") pendingBlocks.push(...section.blocks);
    else { flushBlocks(); sections.push(section); }
  };
  const flushInline = (end: number): void => {
    const slice = normalizeHtmlInlineSource(cleaned.slice(inlineStart, end));
    if (slice === "") return;
    const lines = ctx.parseInline(slice, false).filter((line) => line.length > 0);
    if (lines.length === 0) return;
    const align = aligns.at(-1);
    pendingBlocks.push({ type: "paragraph", lines, ...(align ? { align } : {}) });
  };

  for (let i = 0; i < tags.length; i += 1) {
    const tag = tags[i]!;
    if (!BLOCK_KNOWN_TAGS.has(tag.name) || tag.name === "a" || tag.name === "img" || tag.name === "br" || tag.name === "input") continue;
    flushInline(tag.start);

    if (tag.name === "hr") {
      if (!tag.closing) pendingBlocks.push({ type: "hr" });
      inlineStart = tag.end;
      continue;
    }
    if (tag.name === "table" && !tag.closing) {
      const closeIndex = findMatchingTagIndex(tags, i);
      const end = closeIndex >= 0 ? tags[closeIndex]!.end : cleaned.length;
      const parsed = parseHtmlTable(cleaned.slice(tag.start, end), ctx);
      if (parsed !== null) {
        if (parsed.type === "table") pendingBlocks.push(parsed);
        else pushSection(parsed);
      }
      i = closeIndex >= 0 ? closeIndex : tags.length;
      inlineStart = end;
      continue;
    }
    if (tag.name === "pre" && !tag.closing) {
      const closeIndex = findMatchingTagIndex(tags, i);
      const inner = cleaned.slice(tag.end, closeIndex >= 0 ? tags[closeIndex]!.start : cleaned.length);
      const codeMatch = /^\s*<code(\s+[^>]*)?>([\s\S]*?)<\/code>\s*$/i.exec(inner);
      const cls = codeMatch?.[1] ? parseAttributes(codeMatch[1], ctx.decodeEntities).get("class") ?? "" : "";
      const language = /(?:^|\s)language-([a-z0-9_+-]+)/i.exec(cls)?.[1] ?? "";
      const value = ctx.decodeEntities(codeMatch ? codeMatch[2]! : inner).replace(/^\n|\n$/g, "");
      pendingBlocks.push({ type: "code", language, value });
      inlineStart = closeIndex >= 0 ? tags[closeIndex]!.end : cleaned.length;
      i = closeIndex >= 0 ? closeIndex : tags.length;
      continue;
    }
    if ((tag.name === "ul" || tag.name === "ol") && !tag.closing) {
      const closeIndex = findMatchingTagIndex(tags, i);
      const end = closeIndex >= 0 ? tags[closeIndex]!.end : cleaned.length;
      const start = parsePositiveInt(parseAttributes(tag.attrsRaw, ctx.decodeEntities).get("start"), LIST_NUMBER_LIMIT);
      const list = parseHtmlList(cleaned.slice(tag.start, end), tag.name === "ol", start, ctx);
      if (list !== null) pendingBlocks.push(list);
      inlineStart = end;
      i = closeIndex >= 0 ? closeIndex : tags.length;
      continue;
    }
    if (tag.name === "blockquote" && !tag.closing && depth < MAX_HTML_DEPTH) {
      const closeIndex = findMatchingTagIndex(tags, i);
      const inner = cleaned.slice(tag.end, closeIndex >= 0 ? tags[closeIndex]!.start : cleaned.length);
      const blocks = flattenSectionsToBlocks(parseHtmlFragment(inner, ctx, depth + 1));
      if (blocks.length > 0) pendingBlocks.push({ type: "blockquote", blocks });
      inlineStart = closeIndex >= 0 ? tags[closeIndex]!.end : cleaned.length;
      i = closeIndex >= 0 ? closeIndex : tags.length;
      continue;
    }
    if (/^h[1-6]$/.test(tag.name) && !tag.closing) {
      const closeIndex = findMatchingTagIndex(tags, i);
      const align = parseAlign(parseAttributes(tag.attrsRaw, ctx.decodeEntities).get("align")) === "center" ? "center" : aligns.at(-1);
      const inner = normalizeHtmlInlineSource(cleaned.slice(tag.end, closeIndex >= 0 ? tags[closeIndex]!.start : cleaned.length));
      const content = ctx.joinLines(ctx.parseInline(inner, false));
      if (ctx.hasVisibleInline(content)) {
        pendingBlocks.push({ type: "heading", level: Number(tag.name[1]) as 1 | 2 | 3 | 4 | 5 | 6, content, ...(align ? { align } : {}) });
      }
      inlineStart = closeIndex >= 0 ? tags[closeIndex]!.end : cleaned.length;
      i = closeIndex >= 0 ? closeIndex : tags.length;
      continue;
    }
    if (tag.closing) aligns.pop();
    else if (!tag.selfClosing) {
      const align = tag.name === "center" || parseAlign(parseAttributes(tag.attrsRaw, ctx.decodeEntities).get("align")) === "center" ? "center" : aligns.at(-1);
      aligns.push(align);
    }
    inlineStart = tag.end;
  }

  flushInline(cleaned.length);
  flushBlocks();
  return sections;
}
