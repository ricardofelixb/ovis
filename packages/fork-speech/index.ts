/** Pin this file alone. Callers own source verification, clocks and audio. */
type Part = { kind: string; text?: string; phase?: string; failed?: boolean };
type Text = { kind: "text"; text: string };
type Turn = { role: string; ts: string | null; end_ts?: string | undefined; parts: readonly Part[] };
type Options = { includeProgress?: boolean };
export interface Reply { id: string; text: string; kind: "progress" | "final" }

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
  const final = turnSegments(parts).findLast(segment => segment.kind === "answer");
  const text = final?.parts.map(part => part.text).join("\n\n");
  return text ? { kind: "final", id: JSON.stringify([paneId, turn.ts, text]), text } : null;
}

/** A live transcript must end in prose. Don't reach back across work or a new prompt. */
export function transcriptAnswer(turns: readonly Turn[], options: Options = {}) {
  const turn = turns.at(-1);
  if (turn?.role !== "assistant") return null;
  const tail = turnSegments(turn.parts, "codex").at(-1);
  if (!tail || tail.kind === "work") return null;
  const kind = tail.kind === "commentary" ? "progress" : "final";
  if (kind === "progress" && !options.includeProgress) return null;
  const from = kind === "progress" ? -1 : tail.parts.findLastIndex(p => p.failed || (p.phase && p.phase !== "final_answer")) + 1;
  const text = tail.parts.slice(from).map(p => p.text).join("\n\n").trimEnd();
  if (!text || tail.parts.at(-1)?.failed) return null;
  const user = turns.findLast(t => t.role === "user");
  const prompt = user?.parts.map(p => p.kind === "text" ? p.text : "").join("\n");
  return { kind, text, id: JSON.stringify([user?.ts, turn.ts, kind, text]), prompt, promptTime: user?.ts, answerTime: turn.end_ts ?? turn.ts } as const;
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
