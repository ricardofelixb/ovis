import { createContext, useLayoutEffect, useRef } from "react";

export type ReplyWordMode = false | "still" | "fade";
export const ReplyWordContext = createContext<ReplyWordMode>(false);

/** Keep the inline nodes once drawn, including when the reply finishes or the setting changes. */
export function useReplyWordMode(enabled: boolean, seen: boolean): ReplyWordMode {
  const drawn = useRef(false);
  const usedWords = useRef(false);
  const animate = enabled && !seen && (!drawn.current || usedWords.current);
  const mode = animate ? "fade" : enabled || usedWords.current ? "still" : false;
  useLayoutEffect(() => {
    drawn.current = true;
    usedWords.current ||= enabled;
  }, [enabled]);
  return mode;
}

// Keep spaces as text nodes, and let unspaced Japanese and Chinese text fade a character at a time.
const pieces = /\s+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu;
const space = /^\s/;
const WORD_STEP_MS = 60;
const MAX_STAGGER_MS = 600;

function ReplyWord({ text, delay }: { text: string; delay: number | null }) {
  // An update may finish a word it already started. Its animation and delay stay as they were.
  const firstDelay = useRef(delay).current;
  return <span data-fork-reply-word={firstDelay === null ? undefined : ""}
    style={firstDelay === null ? undefined : { animationDelay: `${firstDelay}ms` }}>{text}</span>;
}

export function ReplyWords({ text, fade }: { text: string; fade: boolean }) {
  const parts = text.match(pieces) ?? [];
  const count = parts.filter((part) => !space.test(part)).length;
  const committed = useRef(0);
  const previous = committed.current;
  useLayoutEffect(() => { committed.current = count; }, [count]);
  const step = Math.min(WORD_STEP_MS, MAX_STAGGER_MS / Math.max(1, count - previous - 1));
  let index = 0;
  return <>{parts.map((part) => {
    if (space.test(part)) return part;
    const word = index++;
    return <ReplyWord key={word} text={part} delay={fade ? Math.round(Math.max(0, word - previous) * step) : null} />;
  })}</>;
}
