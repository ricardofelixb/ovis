/**
 * Animated replies: each new word of the chat's last reply fades in, the way Streamdown
 * (github.com/vercel/streamdown, Apache-2.0) animates a stream. A word is drawn as soon as it
 * arrives, in a span of its own whose CSS animation the browser runs (`[data-fork-fade]` in
 * chat.css), so its room on the line is taken at once and nothing is drawn again while it fades.
 * The words an update brings are staggered STAGGER_MS apart, closer when that would put the last
 * one more than MAX_BACKLOG_MS out, so a burst reads as evenly as a trickle.
 *
 * A word is known by its slot: its place in reading order within its top-level block of its text
 * part (FadePart, FadeBlock), however the block is parsed or mounted. Its slot keeps the time it
 * starts, so an update that draws the word again in another element (a link closed, the stream's
 * tree changed shape) goes on with its fade, and one that has faded in is drawn as it is.
 */
import { createContext, createElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import type { ConversationTurn } from "../../../../../packages/protocol/protocol.ts";
import { answerItems, turnSegments } from "../../lib/workBlocks.ts";

export interface FadeProps {
  style?: CSSProperties;
  [data: `data-${string}`]: string | undefined;
}

export const MarkdownTextContext = createContext<WordFade | null>(null);
/** The text part drawn, by its place among the turn's; null outside a reply's own words, which do not fade. */
const FadePartContext = createContext<number | null>(null);
/**
 * One drawing of a block: `next` is the slot its next word or piece takes, as React visits them in reading order.
 * `last` is the word or piece drawn last, and `line` the line it is on while no space has followed it.
 */
interface FadeScope { readonly place: string; next: number; line: symbol | null; last: string }
const FadeScopeContext = createContext<FadeScope | null>(null);

/** The line of text drawn (a paragraph's line, an item, a cell), however deep in formatting; null between blocks. */
const FadeLineContext = createContext<symbol | null>(null);
export function FadeLine({ children }: { children: ReactNode }): ReactNode {
  const around = useContext(FadeLineContext);
  const [own] = useState(() => Symbol("line"));
  return createElement(FadeLineContext.Provider, { value: around ?? own }, children);
}

export function FadePart({ part, children }: { part: number | null; children: ReactNode }): ReactNode {
  return createElement(FadePartContext.Provider, { value: part }, children);
}

/** A top-level block, the `block`th of its part. Each drawing counts its slots from 0, so drawing it twice (StrictMode) gives the same. */
export function FadeBlock({ block, children }: { block: number; children: ReactNode }): ReactNode {
  const fade = useContext(MarkdownTextContext);
  const part = useContext(FadePartContext);
  const scope: FadeScope | null = fade === null || part === null ? null : { place: `${part}/${block}`, next: 0, line: null, last: "" };
  useLayoutEffect(() => { if (scope !== null) fade?.trim(scope.place, scope.next); });
  return createElement(FadeScopeContext.Provider, { value: scope }, children);
}

/** The fade an element was mounted with: when it starts (null: drawn as it is) and, from the mount, its delay. */
interface Given { readonly start: number | null; readonly delay: number | null }
/** What a mounted run or piece keeps: the drawing it last counted in, its first slot there, and the fade of each word. */
interface Held { scope: FadeScope | null; from: number; given: Given[]; element: string }
const useHeld = (): Held => useRef<Held>({ scope: null, from: 0, given: [], element: "" }).current;

/**
 * The slot `first`, the word or piece about to be drawn, takes. With no space since the last one it is the same word
 * to the reader, and was one in the text until a link closed or a path was whole (`(src/a` to `(` and a chip), so it
 * shares that one's slot. CJK characters are words of their own, but for the punctuation that closes them.
 */
function firstSlot(scope: FadeScope, line: symbol | null, first: string): number {
  const joined = line !== null && scope.line === line && !ONLY_SPACE.test(first)
    && (scope.last === "" || CLOSING_PUNCTUATION.test(first) || !(CJK.test(scope.last) || CJK.test(first)));
  return joined ? scope.next - 1 : scope.next;
}
function moveOn(scope: FadeScope, line: symbol | null, last: string, next: number): void {
  scope.next = next;
  scope.last = last;
  scope.line = ENDS_IN_SPACE.test(last) ? null : line;
}

// Slots are taken as React visits each child, not when a parent makes all its siblings.
// Otherwise the text after <strong> gets a slot before the words inside it.
function FadeText({ fade, text }: { fade: WordFade; text: string }): ReactNode {
  const scope = useContext(FadeScopeContext);
  const line = useContext(FadeLineContext);
  const held = useHeld();
  const words = splitWords(text);
  if (scope === null || words.length === 0) return text;
  const from = held.scope === scope ? held.from : firstSlot(scope, line, words[0]!);
  let slot = from;
  const drawn = words.map((word, index) => {
    if (ONLY_SPACE.test(word)) return word;
    const given = fade.give(scope.place, slot++, held.given[index]);
    held.given[index] = given;
    return createElement("span", { key: index, ...fadeProps(given.delay) }, word);
  });
  held.given.length = words.length;
  if (held.scope !== scope) { held.scope = scope; held.from = from; moveOn(scope, line, words.at(-1)!, slot); }
  return drawn;
}
export function drawFadeText(fade: WordFade | null, key: number, text: string): ReactNode {
  return fade === null ? text : createElement(FadeText, { key, fade, text });
}

/**
 * How a piece that is not a word takes its turn. `leaf` (code, a chip, a rule, an image) takes the
 * next one: its markup (the backticks, the fence) is counted among the words, so it takes none from
 * them. `container` (a bullet, a quote, a table) shows at once as its first word starts: a fade of
 * its own would dim that word's twice.
 */
export type FadeKind = "leaf" | "container";

/**
 * `element` names the one the piece is drawn as now: another in its place (a chart for its source) goes on with the
 * fade. `word` is the piece as firstSlot reads it: some word for a chip, "" for an icon, which any word joins.
 */
export function useFadePiece(kind: FadeKind = "leaf", element = "", word = "chip"): FadeProps | undefined {
  const fade = useContext(MarkdownTextContext);
  const scope = useContext(FadeScopeContext);
  const line = useContext(FadeLineContext);
  const held = useHeld();
  if (fade === null || scope === null) {
    // on the page without a fade: one that takes the turn up again must not hide it
    held.given[0] = { start: null, delay: null };
    return undefined;
  }
  if (held.scope !== scope) {
    held.scope = scope;
    held.from = firstSlot(scope, line, word);
    if (kind === "leaf") moveOn(scope, line, word, held.from + 1);
  }
  if (held.element !== element) {
    held.element = element;
    if (held.given[0] !== undefined) held.given[0] = fade.from(held.given[0].start);
  }
  const given = kind === "leaf" ? fade.give(scope.place, held.from, held.given[0]) : held.given[0] ?? fade.peek(scope.place, held.from);
  held.given[0] = given;
  return fadeProps(given.delay, kind);
}

type PieceRenderer = (props?: FadeProps) => ReactNode;
function FadePiece({ kind, render }: { kind: FadeKind; render: PieceRenderer }): ReactNode {
  return render(useFadePiece(kind));
}
export function drawFadePiece(fade: WordFade | null, key: string | number, render: PieceRenderer, kind: FadeKind = "leaf"): ReactNode {
  return fade === null ? render() : createElement(FadePiece, { key, kind, render });
}

function fadeProps(delay: number | null, kind: FadeKind = "leaf"): FadeProps | undefined {
  return delay === null ? undefined : { "data-fork-fade": kind === "container" ? kind : "", style: { animationDelay: `${delay}ms` } };
}

/** words 60ms apart, an update's words all started within 600ms (Streamdown: 40 and 320); the fade's 250ms is in chat.css */
const STAGGER_MS = 60;
const MAX_BACKLOG_MS = 600;
const MIN_STEP_MS = 4;
/** the fade's own length (chat.css): a word has faded in this long after its delay */
const FADE_MS = 250;

const SPACE = /\s/;
const ONLY_SPACE = /^\s+$/;
const ENDS_IN_SPACE = /\s$/;
// Markdown can give the full stop in `**done**.` its own text run, but it is not a new word.
const CLOSING_PUNCTUATION = /^[.,;:!?…、。！？：；\p{Pe}\p{Pf}]+\s*$/u;
/** CJK has no spaces between words: each of its characters is a word */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}　-〿＀-￯]/u;

/** `text` cut into words, each with the space after it (Streamdown's word split). */
export function splitWords(text: string): string[] {
  const words: string[] = [];
  let word = "";
  let inSpace = false;
  let cjk = false;
  for (const char of text) {
    const space = SPACE.test(char);
    const isCjk = !space && CJK.test(char);
    if (!space && word !== "" && (isCjk || cjk)) { words.push(word); word = ""; inSpace = false; }
    else if (space !== inSpace && word !== "") {
      if (space) { word += char; inSpace = true; continue; }
      words.push(word);
      word = "";
    }
    word += char;
    inSpace = space;
    cjk = isCjk;
  }
  if (word !== "") words.push(word);
  return words;
}

/** How many words the reply's own text holds, as Turn draws it: not thinking, updates folded into the work, or a failed request's row. */
export function turnWords(turn: ConversationTurn, foldUpdates: boolean, requestDetails: boolean): number {
  let count = 0;
  for (const segment of turnSegments(turn.parts, !foldUpdates)) {
    if (segment.kind === "work") continue;
    for (const item of segment.kind === "commentary" ? segment.parts.map((part) => ({ kind: "text" as const, part })) : answerItems(segment.parts, requestDetails)) {
      if (item.kind === "text") count += splitWords(item.part.text).filter((word) => !ONLY_SPACE.test(word)).length;
    }
  }
  return count;
}

export interface Pass {
  /** the first new word's delay and the time between new words */
  readonly base: number;
  readonly step: number;
  /** how many new words the pass may start */
  readonly count: number;
}

/**
 * The delays for `count` new words at `now`: they start where the last update's words stopped
 * (no earlier than now, no later than MAX_BACKLOG_MS out) and STAGGER_MS apart, closer when the
 * last would start past MAX_BACKLOG_MS. Streamdown's timeline `take`. `cursor` is when the last
 * update's words were all started; the new one is returned.
 */
export function takePass(cursor: number, count: number, now: number): { pass: Pass; cursor: number } {
  const start = Math.min(Math.max(cursor, now), now + MAX_BACKLOG_MS);
  const limit = now + MAX_BACKLOG_MS;
  let step = STAGGER_MS;
  if (count > 1 && start + (count - 1) * STAGGER_MS > limit) step = start < limit ? Math.max(MIN_STEP_MS, (limit - start) / (count - 1)) : MIN_STEP_MS;
  return { pass: { base: Math.round(start - now), step, count }, cursor: start + count * step };
}

const NO_PASS: Pass = { base: 0, step: 0, count: 0 };

/** The state of the last reply's fade: when each slot drawn starts to fade, null for one drawn without a fade. */
export class WordFade {
  private key: number | null = null;
  private words = 0;
  private cursor = 0;
  private starts = new Map<string, (number | null | undefined)[]>();
  /** the blocks whose starts this update dropped (`dropAfter`) */
  private dropped = new Set<string>();
  private pass = NO_PASS;
  private passAt = 0;
  private started = 0;
  /** the time the update being drawn counts from; null once it is on the page */
  private now: number | null = null;
  /** the reply was drawn as plain text again (settle) and has not grown since */
  settled = false;

  /** When the last word given a fade has faded in (the clock `update` was given). */
  get settlesAt(): number {
    return this.cursor + FADE_MS;
  }

  /**
   * The reply is done and its fades have played: it is drawn as plain text, its word spans gone, and
   * each word drawn again later (the agent took the turn up again) is drawn as it is, not faded twice.
   */
  settle(): void {
    for (const slots of this.starts.values()) slots.fill(null);
    this.pass = NO_PASS;
    this.settled = true;
  }

  /**
   * Starts an update's pass when the reply drawn at row `key` holds `words` words and held fewer
   * before. A reply on a row that was not there before (`newRow`) fades from its first word; one
   * that was (a send under it dropped) is drawn as it stands. While `still` (the chat was just
   * opened or is hidden) new words are drawn without a fade.
   */
  update(key: number | null, words: number, newRow: boolean, still: boolean, now: number): boolean {
    this.now ??= now;
    if (key !== this.key) {
      this.key = key;
      this.words = newRow && !still ? 0 : words;
      this.pass = NO_PASS;
      if (this.starts.size > 1_000) this.starts = new Map();
    }
    if (words === this.words) return false;
    const grew = still ? 0 : Math.max(0, words - this.words);
    this.words = words;
    this.now = now;
    const taken = takePass(this.cursor, grew, now);
    if (grew > 0) { this.settled = false; this.cursor = taken.cursor; }
    this.pass = taken.pass;
    this.passAt = now;
    this.started = 0;
    return true;
  }

  /** The update is on the page: words first drawn after it (a fold opened, an image's text) are not new and get no fade. */
  commit(): void {
    this.pass = NO_PASS;
    this.now = null;
    this.dropped.clear();
  }

  /**
   * A new word is drawn in the block at `place`. Text only arrives at the end, so the blocks after it hold other text
   * than they did (a lone `-` joined the list above it): their starts belong to words that are no longer there.
   */
  private dropAfter(place: string): void {
    const [part, block] = place.split("/");
    for (const other of this.starts.keys()) {
      const [otherPart, otherBlock] = other.split("/");
      if (otherPart === part && Number(otherBlock) > Number(block)) { this.starts.delete(other); this.dropped.add(other); }
    }
  }

  /** The block at `place` holds `count` slots now: those of words it no longer has are free for new ones. */
  trim(place: string, count: number): void {
    const slots = this.starts.get(place);
    if (slots !== undefined && slots.length > count) slots.length = count;
  }

  /**
   * The fade of the word in `slot`: the one its element was mounted with (`held`), or the slot's own, given the first
   * time it is drawn. An element React kept for an earlier word (a raw address's, now its link's) starts when that does.
   */
  give(place: string, slot: number, held?: Given): Given {
    let slots = this.starts.get(place);
    if (slots === undefined) this.starts.set(place, slots = []);
    const own = slots[slot];
    if (held !== undefined && (own !== undefined || !this.dropped.has(place))) {
      if (own === null) return { start: null, delay: null };
      if (own !== undefined && held.start !== null && held.delay !== null && own < held.start) return { start: own, delay: held.delay - (held.start - own) };
      slots[slot] = held.start;
      return held;
    }
    if (own !== undefined) return this.from(own);
    const start = this.nextStart();
    this.started += 1;
    if (this.now !== null) slots[slot] = start;
    if (start !== null) this.dropAfter(place);
    // an element kept from the text that was here counts its delay from when it began to fade
    return start !== null && held !== undefined && held.start !== null && held.delay !== null ? { start, delay: held.delay + start - held.start } : this.from(start);
  }

  /** The fade `slot` has or would be given next, without taking it. */
  peek(place: string, slot: number): Given {
    const start = this.starts.get(place)?.[slot];
    return this.from(start === undefined ? this.nextStart() : start);
  }

  /** The delay of the word in `slot`; null draws it as it is. */
  delay(place: string, slot: number): number | null {
    return this.give(place, slot).delay;
  }

  /** The pass's next start; a word past its count waits with the last one, never ahead of it. */
  private nextStart(): number | null {
    const { base, step, count } = this.pass;
    return count === 0 ? null : this.passAt + Math.round(base + Math.min(this.started, count - 1) * step);
  }

  /** The fade of an element mounted now whose word starts at `start`. */
  from(start: number | null): Given {
    const delay = start === null ? null : Math.round(start - (this.now ?? performance.now()));
    return { start, delay: delay === null || delay <= -FADE_MS ? null : delay };
  }
}

/**
 * Animate the newest assistant turn, including when its first update is a complete reply.
 * Rows the reader already saw seed the count without starting an animation. After the last
 * fade of a finished reply, drop the spans so they don't accumulate in the transcript.
 */
export function useWordFade(turn: ConversationTurn, enabled: boolean, seen: boolean, live: boolean, foldUpdates: boolean, requestDetails: boolean): WordFade | null {
  const [fade] = useState(() => new WordFade());
  const [, wake] = useState(0);
  const words = useMemo(() => turn.role === "assistant" ? turnWords(turn, foldUpdates, requestDetails) : 0, [turn, foldUpdates, requestDetails]);
  const now = performance.now();
  fade.update(0, words, true, !enabled || seen, now);
  useLayoutEffect(() => fade.commit());
  const settlesAt = fade.settlesAt;
  if ((!enabled || (!live && now >= settlesAt)) && !fade.settled) fade.settle();
  else if (enabled && live) fade.settled = false;
  const plain = !enabled || fade.settled;
  useEffect(() => {
    if (live || plain) return;
    const timer = window.setTimeout(() => wake((count) => count + 1), Math.max(0, settlesAt - performance.now()) + 16);
    return () => window.clearTimeout(timer);
  }, [live, plain, settlesAt]);
  return plain ? null : fade;
}
