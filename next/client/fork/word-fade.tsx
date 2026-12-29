import { type ReactNode, useContext, useRef } from "react";
import { Grows } from "../chat/left-open.ts";

const SPACE = /\s/, CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** Words 60ms apart, those an update brings all started within 600ms. */
const STAGGER_MS = 60, MAX_BACKLOG_MS = 600;

/** `text` cut into words, each with the space after it; a CJK character is a word of its own. */
export function splitWords(text: string): string[] {
  const words: string[] = [];
  let word = "";
  for (const char of text) {
    const last = word.at(-1) ?? "";
    if (word && !SPACE.test(char) && (SPACE.test(last) || CJK.test(char) || CJK.test(last))) { words.push(word); word = ""; }
    word += char;
  }
  if (word) words.push(word);
  return words;
}

/** Each new word of the reply being written fades in; what was read before stands as plain text. */
export function Faded({ text }: { text: string }): ReactNode {
  const grows = useContext(Grows), delays = useRef<number[] | null>(null);
  if (grows && document.documentElement.dataset["forkReplyAnimation"] === "word") delays.current ??= [];
  const given = delays.current;
  if (!given) return text;
  const words = splitWords(text), fresh = words.length - given.length, step = Math.min(STAGGER_MS, MAX_BACKLOG_MS / Math.max(1, fresh));
  for (let at = 0; at < fresh; at++) given.push(Math.round(at * step));
  return words.map((word, i) => <span key={i} data-fork-fade style={{ animationDelay: `${given[i]}ms` }}>{word}</span>);
}
