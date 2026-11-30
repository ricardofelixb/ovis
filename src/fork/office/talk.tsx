/**
 * Talk mode: the Pixel office over the whole screen, to talk to its agents. A tap on a desk listens through the
 * composer's dictation engine (lib/voice.ts, the Voice input setting's), a second tap sends the words to that agent's
 * pane as the composer's send does, and its next reply is read aloud through Speak replies (voice/speakReplies.tsx).
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { errorNote } from "../../components/VoiceInput.tsx";
import { composerMessage, submitNote } from "../../lib/compose.ts";
import { useT } from "../../lib/i18n.ts";
import { useMachineSessions } from "../../lib/machineSessionContext.tsx";
import { useSettings } from "../../lib/settings.ts";
import { useVoiceInput } from "../../lib/voice.ts";
import { talkTo } from "../voice/speakReplies.tsx";
import { speechBusy, stopSpeech, unlockSpeech } from "../voice/speech.ts";
import { useLoop } from "./loop.ts";

export interface TalkTarget { key: string; machineId: string; paneId: string }
export interface Talk {
  open: boolean;
  /** the desk listened to now */
  listening: string | null;
  /** the words last sent, under the pet they went to */
  heard: { key: string; text: string } | null;
  /** the hint, or why nothing is heard or sent */
  note: string | null;
  setOpen(open: boolean): void;
  tap(to: TalkTarget): void;
}

export const TalkContext = createContext<Talk | null>(null);
/** a desk's tap while talk mode is open, else null: it then opens the pane as always */
export const useTalk = (): Talk | null => { const talk = useContext(TalkContext); return talk?.open === true ? talk : null; };

// a focused button takes the space bar itself: a focused desk talks through its own click
const typing = (target: EventTarget | null): boolean => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName));

/** `selected` is the desk the space bar talks to; `shown` whether the office shows its talk button at all; tests hand in their microphone. */
export function useTalkMode(shown: boolean, selected: TalkTarget | null, useVoice: typeof useVoiceInput = useVoiceInput): Talk {
  const t = useT();
  const { settings } = useSettings();
  const sessions = useMachineSessions();
  const [open, setOpen] = useState(false);
  const [heard, setHeard] = useState<Talk["heard"]>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [aimed, setAimed] = useState<TalkTarget | null>(null);
  const aim = useRef<TalkTarget | null>(null);
  const on = open && shown;

  const send = (to: TalkTarget, words: string): void => {
    const message = composerMessage(words.replace(/\s+/g, " ").trim());
    if (message === "") return;
    const sent = sessions?.get(to.machineId).socket.submit(to.paneId, message, message) ?? null;
    if (sent === null) { setFailed(t("Not sent: this PC is not connected.")); return; }
    talkTo(to.key, settings);
    setHeard({ key: to.key, text: message });
    void sent.then((result) => { if (!result.ok) setFailed(submitNote(result.code, result.message)); });
  };
  const voice = useVoice({
    mode: "chat", enabled: on && settings.voiceInput !== "off", polish: false,
    onText: ({ text }) => { const to = aim.current; aim.current = null; setAimed(null); if (to !== null) send(to, text); },
  });

  const tap = (to: TalkTarget): void => {
    unlockSpeech();
    if (speechBusy()) { stopSpeech(); return; }
    if (!voice.available || voice.state === "transcribing") return;
    setFailed(null);
    const recording = voice.state === "starting" || voice.state === "recording";
    if (recording && aim.current?.key === to.key) { voice.finish(); return; }
    if (recording) voice.cancel();
    aim.current = to;
    setAimed(to);
    setHeard(null);
    voice.press();
  };
  const latest = useRef({ tap, selected });
  latest.current = { tap, selected };

  useEffect(() => {
    if (!on) return;
    const key = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
      else if (event.key === " " && !event.repeat && !typing(event.target) && latest.current.selected !== null) { event.preventDefault(); latest.current.tap(latest.current.selected); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [on]);
  // closed: the take is dropped, and the agents talked to speak no more unless their own switch is on
  const cancel = voice.cancel;
  useEffect(() => {
    if (on) return;
    cancel();
    aim.current = null;
    setAimed(null);
    setHeard(null);
    setFailed(null);
    talkTo(null, settings);
  }, [on]);
  const settingsNow = useRef(settings);
  settingsNow.current = settings;
  useEffect(() => () => { cancel(); talkTo(null, settingsNow.current); }, []);

  const listening = aimed !== null && (voice.state === "starting" || voice.state === "recording") ? aimed.key : null;
  const off = settings.voiceInput === "off" ? t("Turn on Voice input in Settings") : voice.unavailableReason === null ? null : errorNote(t, voice.unavailableReason);
  const note = failed ?? (voice.error === null ? null : errorNote(t, voice.error)) ?? (voice.available ? null : off) ?? (listening === null && voice.state === "idle" ? t("Tap a desk to talk") : null);
  return { open: on, listening, heard, note, setOpen, tap };
}

/** the office's top right button: into talk mode and out of it */
export function TalkButton({ talk }: { talk: Talk }) {
  const t = useT();
  const label = talk.open ? t("Leave talk mode") : t("Talk mode");
  return <button type="button" className="fork-office-talk-toggle" aria-label={label} title={label} aria-pressed={talk.open} onClick={() => talk.setOpen(!talk.open)}>
    {talk.open ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
  </button>;
}

/** the pulse around the pet listened to, in steps (loop.ts), still under reduced motion */
export function TalkRing() {
  const ref = useLoop<HTMLElement>({ keyframes: [{ opacity: 0.9, transform: "scale(0.92)" }, { opacity: 0.25, transform: "scale(1.12)" }], duration: 1200, easing: "steps(4)", direction: "alternate" });
  return <i ref={ref} className="fork-office-talk-ring" aria-hidden="true" />;
}
