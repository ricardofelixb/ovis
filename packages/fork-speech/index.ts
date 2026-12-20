/** Pin this file alone. Callers own source verification, clocks and audio. */
type Part = { kind: string; text?: string; phase?: string; failed?: boolean };
type Text = { kind: "text"; text: string };
type Turn = { role: string; ts: string | null; end_ts?: string | undefined; parts: readonly Part[] };
type Options = { includeProgress?: boolean };
export interface Reply { id: string; text: string; kind: "progress" | "final" }

function lastIndex<T>(list: readonly T[], matches: (item: T) => boolean): number {
  for (let i = list.length - 1; i >= 0; i--) if (matches(list[i]!)) return i;
  return -1;
}

const isProse = (part: Part): part is Part & Text => part.kind === "text" && !!part.text?.trim();
export const isAnswer = <P extends Part>(part: P): part is P & Text => isProse(part) && part.phase !== "commentary";
export const isWork = (part: Part): boolean => part.kind !== "text" || (isProse(part) && part.phase === "commentary");

type Segment<P> = { kind: "work"; start: number; parts: P[] }
  | { kind: "commentary"; start: number; parts: (P & Text)[] }
  | { kind: "answer"; start: number; parts: (P & Text)[] };

/** Also used by Chat. Preserve the original parts and indices, including failed requests. */
export function turnSegments<P extends Part>(parts: readonly P[], agent?: string | null): Segment<P>[] {
  const segments: Segment<P>[] = [];
  parts.forEach((part, index) => {
    const last = segments.at(-1);
    if (agent === "codex" && isProse(part) && part.phase === "commentary") {
      if (last?.kind === "commentary") last.parts.push(part);
      else segments.push({ kind: "commentary", start: index, parts: [part] });
    } else if (isAnswer(part)) {
      if (last?.kind === "answer") last.parts.push(part);
      else segments.push({ kind: "answer", start: index, parts: [part] });
    } else if (isWork(part)) {
      if (last?.kind === "work") last.parts.push(part);
      else segments.push({ kind: "work", start: index, parts: [part] });
    }
  });
  return segments;
}

/** Web reads the last answer even for a turn ending on work. */
export function replyToSpeak(paneId: string, turn: Turn): Reply | null {
  if (turn.role !== "assistant") return null;
  const parts = turn.parts.filter(part => part.kind !== "text" || !part.failed);
  const final = turnSegments(parts).filter(segment => segment.kind === "answer").at(-1);
  const text = final?.parts.map(part => part.text).join("\n\n");
  return text ? { kind: "final", id: JSON.stringify([paneId, turn.ts, text]), text } : null;
}

/** Only commentary can precede ongoing work. Never reach back across a new prompt. */
export function transcriptAnswer(turns: readonly Turn[], options: Options = {}) {
  const turn = turns.at(-1);
  if (turn?.role !== "assistant") return null;
  const segments = turnSegments(turn.parts, "codex");
  const tail = segments.at(-1)?.kind === "work" && segments.at(-2)?.kind === "commentary" ? segments.at(-2) : segments.at(-1);
  if (!tail || tail.kind === "work") return null;
  const kind = tail.kind === "commentary" ? "progress" : "final";
  if (kind === "progress" && !options.includeProgress) return null;
  const from = kind === "progress" ? -1 : lastIndex(tail.parts, p => !!p.failed || (p.phase !== undefined && p.phase !== "final_answer")) + 1;
  const text = tail.parts.slice(from).map(p => p.text).join("\n\n").trimEnd();
  if (!text || tail.parts.at(-1)?.failed) return null;
  const user = turns[lastIndex(turns, t => t.role === "user")];
  const prompt = user?.parts.map(p => p.kind === "text" ? p.text : "").join("\n");
  return { kind, text, id: JSON.stringify([user?.ts, turn.ts, kind, text]), prompt, promptTime: user?.ts, answerTime: turn.end_ts ?? turn.ts } as const;
}

/** Playback calls done on completion or failure. A cancelled item's callback is harmless. */
export function speechQueue<T extends { owner: string; id: string }>(output: {
  play(item: T, done: () => void): void; stop(): void; rest?(): void;
}) {
  let waiting: T[] = [], active: T | undefined;
  let session = 0;
  function next() {
    const mine = ++session;
    active = waiting.shift();
    if (!active) { output.rest?.(); return; }
    output.play(active, () => { if (mine === session) next(); });
  }
  function push(item: T) {
    const same = (other: T) => other.id === item.id && (other.owner === item.owner || !other.owner);
    if ((active && same(active)) || waiting.some(same)) return;
    waiting.push(item);
    if (!active) next();
  }
  function dropUnless(keep: (owner: string) => boolean) {
    waiting = waiting.filter(item => keep(item.owner));
    if (active && !keep(active.owner)) { session++; output.stop(); next(); }
  }
  function clear() {
    session++;
    waiting = [];
    active = undefined;
    output.stop();
  }
  return { push, drop: (owner: string) => dropUnless(key => key !== owner), dropUnless, clear };
}

type Pane = { key: string; status: string; turn?: string | number };
interface Reader<P> extends Options {
  wanted(key: string): boolean;
  read(pane: P, attempt: number): Promise<Reply | null>;
  wait(ms: number): Promise<void>;
  delays?: readonly number[];
  enqueue(pane: P, reply: Reply): void;
  drop(key: string): void;
}

/** Observe complete snapshots. Supply turn only for independently verified prompts, including mid-work follow-ups. */
export function watchReplies<P extends Pane>(reader: Reader<P>) {
  type Slot = { pane: P; progress: boolean; reply?: Reply | null };
  const pending = new Map<string, Slot>(), line: Slot[] = [];
  const spoken = new Map<string, string>(), updates = new Map<string, Set<string>>();
  let seen = new Map<string, P>();
  const current = (slot: Slot) => pending.get(slot.pane.key) === slot && reader.wanted(slot.pane.key);
  // Reserve final order at the status edge, not when a late transcript arrives.
  function drain() {
    while (line[0] && (line[0].reply !== undefined || !current(line[0]))) {
      const slot = line.shift()!;
      if (!current(slot)) continue;
      pending.delete(slot.pane.key);
      if (slot.reply) reader.enqueue(slot.pane, slot.reply);
    }
  }
  async function read(slot: Slot) {
    const { pane, progress } = slot, { key } = pane;
    pending.set(key, slot);
    if (!progress) line.push(slot);
    const delays = progress ? [0] : reader.delays ?? [0, 1500, 1500];
    for (const [attempt, delay] of delays.entries()) {
      if (delay) await reader.wait(delay);
      if (!current(slot)) return;
      const reply = await reader.read(pane, attempt).catch(() => null);
      if (!current(slot)) return;
      if (!reply || reply.kind !== (progress ? "progress" : "final")) continue;
      if (progress) {
        const heard = updates.get(key) ?? new Set<string>();
        if (!heard.has(reply.id)) {
          updates.set(key, heard.add(reply.id));
          reader.enqueue(pane, reply);
        }
        break;
      }
      if (spoken.get(key) === reply.id) continue;
      spoken.set(key, reply.id);
      slot.reply = reply;
      break;
    }
    if (progress) pending.delete(key);
    else { slot.reply ??= null; drain(); }
  }
  function forsake() {
    for (const key of pending.keys()) if (!reader.wanted(key)) pending.delete(key);
    drain();
  }
  async function observe(panes: readonly P[]) {
    const next = new Map(panes.map(p => [p.key, p]));
    const reads: Promise<void>[] = [];
    for (const key of seen.keys()) if (!next.has(key)) {
      pending.delete(key);
      spoken.delete(key);
      if (updates.delete(key)) reader.drop(key);
    }
    for (const pane of panes) {
      const { key, status } = pane, before = seen.get(key);
      const working = status === "working", was = before?.status === "working";
      const began = before && (before.turn !== pane.turn || (working && !was));
      if (before?.turn !== undefined && pane.turn !== undefined && before.turn !== pane.turn) spoken.delete(key);
      if (began || (was && !working)) {
        pending.delete(key);
        if (updates.delete(key) || began) reader.drop(key);
      }
      if (!reader.wanted(key)) continue;
      if (working && reader.includeProgress && !pending.has(key)) reads.push(read({ pane, progress: true }));
      if (was && (status === "idle" || status === "done")) reads.push(read({ pane, progress: false }));
    }
    seen = next;
    forsake();
    await Promise.all(reads);
  }
  return { observe, forsake };
}

/** Shared with the host's footedAnswer. Its rollout and composer checks stay on the host. */
export const CODEX_TOOL_CALL = /^\u2022 (?:Ran|You ran|Called|Explored|Searched|Waited|Running|Calling|Exploring|Searching|Waiting)(?:\s|$)/;
const clock = "(?:(?:1[0-2]|[1-9]):[0-5]\\d [AP]M|(?:[01]\\d|2[0-3]):[0-5]\\d)";
export const CODEX_TURN_FOOTER = new RegExp(`^[ \\t]*Worked for <?\\d+(?:ms|s|m|h)(?: \\d+(?:ms|s|m|h))*(?: \\u2022 (?:[A-Z][a-z]{2} \\d{1,2}(?:, \\d{4})? at )?${clock})?[ \\t]*\\r?$`);
export function codexAnswerStart(lines: readonly string[], last: number): number | null {
  while (last > 0 && /^(?:\s|$)/.test(lines[last]!)) last--;
  return lines[last]?.startsWith("• ") ? last : null;
}
export const EMPTY_COMPOSER = /^[›»](?:\s+Ask Codex to do anything)?$/;
export const MODEL_ROW = /^\S+(?:[ \t]+\S+){0,3}[ \t]+(?:default|minimal|none|low|medium|high|xhigh|max|ultra)(?:[ \t]+[Ff]ast)?[ \t]*·/;
export const FOOTER = new RegExp(`${MODEL_ROW.source}|^(?:\\d+% context left\\b|⚠\\s*\\d+\\s*warnings?\\b|(?:←[^·]*·\\s*)?\\?\\s*for shortcuts\\b|[/\\\\]|[A-Za-z]:\\\\)`);
const limit = "(?:5h|daily|weekly|monthly|annual|usage|secondaryusage)", left = "(?:<1|100|\\d{1,2})%";
const reset = `·resetsat${clock.replace(" ", "")}(?:on\\d{1,2}[A-Z][a-z]{2})?`;
const notice = new RegExp(`^⚠(?:${limit}|monthlyspend)(?:limit:(?:only)?${left}left(?:${reset})?(?:·/status)?|${left}left)$`, "u");
const headsUp = new RegExp(`^⚠Headsup,youhavelessthan(?:100|\\d{1,2})%ofyour${limit}limitleft\\.(?:Run/statusforabreakdown\\.)?$`, "u");
export function codexUsageNotice(rows: readonly string[]): "limit" | "heads-up" | null {
  const joined = rows.join("").replace(/\s/gu, "");
  return notice.test(joined) ? "limit" : headsUp.test(joined) ? "heads-up" : null;
}
/** A notice can wrap mid-word. Accept one of each, only whole (the longest spans 82 non-space characters). */
export function beforeCodexNotices(rows: readonly { line: string }[], end: number) {
  const seen = new Set<string>();
  while (end >= 0 && seen.size < 3) {
    let start = end, text = rows[end]!.line.trim();
    const background = /^[1-9]\d* background terminals? running · \/ps to view · \/stop to close$/.test(text);
    text = text.replace(/\s/gu, "");
    while (!background && start > 0 && !text.startsWith("⚠") && text.length < 82) text = rows[--start]!.line.replace(/\s/gu, "") + text;
    const kind = background ? "background" : text.length <= 82 && codexUsageNotice([text]);
    if (!kind || seen.has(kind)) break;
    seen.add(kind);
    end = start - 1;
  }
  return end;
}
const promptRow = /^[›»](?: |$)/;
const folded = /^ {4,}[▸▾⌕] \S/;
const activity = /^• (?:Edited|Editing|Thinking|Thought|Reasoning|Worked|Working|Error|Failed|Tool output)\b|^• Tip:/i;

/** Only for an identity-checked, complete Codex visible screen. The caller confirms completion or opts into live updates. */
export function visibleAnswer(value: string, { working = false, includeProgress }: Options & { working?: boolean } = {}) {
  const lines = value.split(/\r?\n/).map(line => line.trimEnd());
  const composer = lastIndex(lines, line => promptRow.test(line));
  const footer = lines.slice(composer + 1).filter(Boolean);
  if (composer < 3 || lines[composer - 1] || !footer.length || footer.length > 2 || footer.some(line => !/^  [^\s•›▸└│├]/.test(line))) return null;
  const body = lines.slice(0, composer);
  const user = lastIndex(body, line => promptRow.test(line));
  const start = Math.max(user, lastIndex(body, line => line.startsWith("▸ ") && CODEX_TURN_FOOTER.test(line.slice(2))));
  if (start < 0) return null;
  const promptLines = user < 0 ? [] : [body[user]!.slice(2)];
  for (let j = user + 1; user >= 0 && body[j]?.startsWith("  "); j++) promptLines.push(body[j]!.slice(2));
  const prompt = promptLines.join("\n");
  if (body[start + (start === user ? promptLines.length : 1)] !== "") return null;
  const content = body.map((line, at) => ({ line, at })).filter(row => row.line);
  let end = content[beforeCodexNotices(content, content.length - 1)]!.at + 1, completedFooter = false;
  if (working) {
    if (!includeProgress) return null;
    if (body[end - 1]?.startsWith("  └ ")) end--;
    if (!/^• Working \([^)]+• esc to interrupt\)/.test(body[--end] ?? "")) return null;
  } else if (body[end - 2] === "" && CODEX_TURN_FOOTER.test(body[end - 1]!)) {
    completedFooter = !!body[end - 3] && EMPTY_COMPOSER.test(lines[composer]!) && footer.every(row => FOOTER.test(row.trim()));
    end--;
  }

  // Work may follow an update but never a final. Never cross the latest prompt or divider.
  let first = codexAnswerStart(body, end - 1);
  while (working && first !== null && first > start && CODEX_TOOL_CALL.test(body[first]!)) {
    end = first;
    first = codexAnswerStart(body, end - 1);
  }
  if (first === null || first <= start || body[first - 1] !== "" || activity.test(body[first]!) || CODEX_TOOL_CALL.test(body[first]!)) return null;
  const rows = body.slice(first, end);
  const group = rows.findIndex(line => folded.test(line));
  if (working && group >= 0) rows.length = group;
  if (rows.slice(1).some((line, i) => line && ((!rows[i] && CODEX_TURN_FOOTER.test(line)) || !line.startsWith("  ") || /^\s+[└│├↳]/.test(line) || folded.test(line)))) return null;
  const text = rows.map(line => line.slice(2)).join("\n").trimEnd();
  const kind = working ? "progress" : "final";
  return text ? { kind, text, completedFooter, id: JSON.stringify([prompt, kind, text]), prompt, promptTime: undefined, answerTime: undefined } as const : null;
}

/** The words a listener should hear: code blocks, tables, images and addresses go, link text and prose stay. */
export function speechText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?(?:```|$)/g, "\n")
    .replace(/^[ \t]*\|.*\|[ \t]*$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/(\*\*|__|~~|\*|_)(\S(?:.*?\S)?)\1/g, "$2")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^[ \t]{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+[.)]\s+)/gm, "")
    .replace(/^[ \t]*[-*_]{3,}[ \t]*$/gm, "")
    .split(/\n{2,}/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter((block) => /[\p{L}\p{N}]/u.test(block))
    .join("\n\n");
}

/** One sentence first, then up to twice the previous length. Long sentences may reach the /api/speech cap. */
export function speechChunks(text: string, size = 300, maxChars = 1000): string[] {
  if (!Number.isSafeInteger(maxChars) || maxChars < 2) throw new RangeError("Invalid speech request limit");
  const sentences = text.split(/\n{2,}/).flatMap((block) => block.match(/.+?(?:[.!?]+["')\]]*(?=\s|$)|$)\s*/g) ?? [])
    .map((sentence) => sentence.trim()).filter(Boolean)
    .flatMap((sentence) => {
      const parts: string[] = [];
      let rest = sentence;
      while (rest.length > maxChars) {
        const cut = rest.lastIndexOf(" ", maxChars);
        const at = cut > 0 ? cut : maxChars - Number(/[\uD800-\uDBFF]/.test(rest[maxChars - 1]!));
        parts.push(rest.slice(0, at));
        rest = rest.slice(at).trim();
      }
      return [...parts, rest];
    });
  const chunks: string[] = [];
  let limit = 0;
  for (const sentence of sentences) {
    const last = chunks.length > 1 ? chunks.at(-1)! : null;
    if (last !== null && last.length + sentence.length + 1 <= limit) {
      chunks[chunks.length - 1] = `${last} ${sentence}`;
      continue;
    }
    if (chunks.length > 0) limit = Math.min(size, maxChars, Math.max(60, 2 * chunks.at(-1)!.length));
    chunks.push(sentence);
  }
  return chunks;
}
