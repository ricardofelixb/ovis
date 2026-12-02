/**
 * Read back what I dictate: with it on (right-click on the composer's mic, a long press on touch, or Settings), the
 * reply to a message dictated with that mic is read aloud, whether its agent speaks or not (speakReplies.tsx). The
 * phone keyboard's own mic cannot be told apart from typing, so it does not count.
 */
import { useCallback, useEffect, useRef, type HTMLAttributes, type PointerEvent } from "react";
import type { Dictation } from "../../components/VoiceInput.tsx";
import { useSettings } from "../../lib/settings.ts";
import { sidebarPinKey } from "../../lib/sidebarPins.ts";
import { readBackReply } from "./speakReplies.tsx";
import { unlockSpeech } from "./speech.ts";

/** How long a touch holds the idle mic to switch Read back. */
const LONG_PRESS_MS = 600;

const micProps = new WeakMap<Dictation, HTMLAttributes<HTMLSpanElement>>();

/** The fork's handlers and state for the mic of `dictation` (VoiceInput's MicButton): none but for the composer's. */
export const forkMicProps = (dictation: Dictation): HTMLAttributes<HTMLSpanElement> => micProps.get(dictation) ?? {};

/** Composer's dictation, whose sends ask for the reply to be read back after a take of its mic. */
export function useForkReadBack(dictation: Dictation, machineId: string, paneId: string): Dictation {
  const { settings, update } = useSettings();
  const on = settings.readAloud && settings.readBackDictation;
  // a take went into the draft since the last send
  const dictated = useRef(false);
  if (dictation.voice.state !== "idle") dictated.current = true;
  useEffect(() => { dictated.current = false; }, [machineId, paneId]);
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
  const latest = useRef({ on, key: sidebarPinKey(machineId, paneId), forget: dictation.forget });
  latest.current = { on, key: sidebarPinKey(machineId, paneId), forget: dictation.forget };
  // called as a message is sent (Composer's claim)
  const forget = useCallback((): void => {
    latest.current.forget();
    if (latest.current.on && dictated.current) readBackReply(latest.current.key);
    dictated.current = false;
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
