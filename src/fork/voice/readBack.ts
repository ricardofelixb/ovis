/**
 * Read back what I dictate: with it on (right-click on the composer's mic, a long press on touch, or Settings), the
 * reply to a message dictated with that mic is read aloud, whether its agent speaks or not (speakReplies.tsx). The
 * phone keyboard's own mic cannot be told apart from typing, so it does not count.
 */
import { useCallback, useEffect, useRef, type HTMLAttributes, type PointerEvent } from "react";
import { paneStorageId } from "../../../shared/machines.ts";
import type { Dictation, DictationOptions } from "../../components/VoiceInput.tsx";
import { composerDraftKey, composerDrafts } from "../../lib/composerDraft.ts";
import { useSettings } from "../../lib/settings.ts";
import { sidebarPinKey } from "../../lib/sidebarPins.ts";
import { readBackReply } from "./speakReplies.tsx";
import { unlockSpeech } from "./speech.ts";

/** How long a touch holds the idle mic to switch Read back. */
const LONG_PRESS_MS = 600;

const micProps = new WeakMap<Dictation, HTMLAttributes<HTMLSpanElement>>();

/** The fork's handlers and state for the mic of `dictation` (VoiceInput's MicButton): none but for the composer's. */
export const forkMicProps = (dictation: Dictation): HTMLAttributes<HTMLSpanElement> => micProps.get(dictation) ?? {};

/** The words `value` adds to `before`: what lies between their common start and end. */
function inserted(before: string, value: string): string {
  let start = 0;
  while (start < before.length && before[start] === value[start]) start++;
  let end = 0;
  while (end < before.length - start && before.at(-1 - end) === value.at(-1 - end)) end++;
  return value.slice(start, value.length - end).trim();
}

/** Composer's dictation (`useDictation` is passed in), whose accepted sends holding words its mic wrote ask for the reply to be read back. */
export function useForkReadBack(useDictation: (options: DictationOptions) => Dictation, options: DictationOptions, machineId: string, paneId: string): Dictation {
  const { settings, update } = useSettings();
  const on = settings.readAloud && settings.readBackDictation;
  // the words the mic wrote into the draft since the last accepted send: a message holding none was typed
  const dictated = useRef<string[]>([]);
  useEffect(() => { dictated.current = []; }, [machineId, paneId]);
  const dictation = useDictation({
    ...options,
    write: (value, caret) => {
      const words = inserted(options.read(), value);
      if (words) dictated.current.push(words);
      options.write(value, caret);
    },
  });
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; fired: boolean } | null>(null);
  useEffect(() => () => clearTimeout(press.current?.timer), []);
  const flip = (): void => {
    if (!settings.readAloud) return;
    // the tap is what lets later replies play with none (iOS)
    if (!settings.readBackDictation) unlockSpeech();
    update((current) => ({ readBackDictation: !current.readBackDictation }));
  };
  // read as the long press ends, after the pointerdown that may have started a take
  const state = useRef(dictation.voice.state);
  state.current = dictation.voice.state;
  const idle = (): boolean => state.current === "idle";
  const release = (): void => { clearTimeout(press.current?.timer); };

  // stable, as upstream's: the composer's send callback depends on it
  const latest = useRef({ on, machineId, paneId, forget: dictation.forget });
  latest.current = { on, machineId, paneId, forget: dictation.forget };
  // called as Composer claims the draft to send it: the draft then holds the message, until the send settles or ends
  const forget = useCallback((): void => {
    const { on, machineId, paneId } = latest.current;
    latest.current.forget();
    const key = composerDraftKey(paneStorageId(machineId, paneId));
    const sent = composerDrafts.read(key).text;
    const undo = on && dictated.current.some((words) => sent.includes(words)) ? readBackReply(sidebarPinKey(machineId, paneId)) : null;
    const ended = (): void => {
      if (composerDrafts.read(key).sending) return;
      stop();
      // an accepted send took the message out of the draft; a refused one left it there, dictated still
      if (composerDrafts.read(key).text.startsWith(sent)) undo?.();
      else dictated.current = [];
    };
    const stop = composerDrafts.subscribe(ended);
    ended();
  }, []);
  const wrapped: Dictation = { ...dictation, forget };
  micProps.set(wrapped, {
    ...(on ? { "data-fork-read-back": "true" } : {}),
    onContextMenu: (event) => {
      event.preventDefault();
      // a touch's long press is timed below, the same on every phone
      if (press.current === null && idle()) flip();
    },
    onPointerDownCapture: (event: PointerEvent) => {
      press.current = null;
      if (event.pointerType === "mouse") return;
      // a hold that records (the server's dictation) is not a long press
      const held = { fired: false, timer: setTimeout(() => { if (idle()) { held.fired = true; flip(); } }, LONG_PRESS_MS) };
      press.current = held;
    },
    onPointerUpCapture: release,
    onPointerCancelCapture: release,
    onClickCapture: (event) => {
      // the click that ends a long press starts no take
      if (press.current?.fired) event.stopPropagation();
      press.current = null;
    },
  });
  return wrapped;
}
