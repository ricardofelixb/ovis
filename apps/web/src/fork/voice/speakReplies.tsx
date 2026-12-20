/**
 * Speak replies: an agent switched on from its row's menu reads each reply it ends aloud by itself, on this device
 * only, through the read-aloud queue (speech.ts). Every agent starts silent and a sub-agent inherits nothing. Job
 * runners (ovis.view=work) are in no snapshot (packages/hc/snapshot.ts), so none ever speaks.
 */
import { useEffect, useRef } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { agentDisplayName } from "../../../../../packages/protocol/agent-names.ts";
import { paneStorageId, type Machine } from "../../../../../packages/protocol/machines.ts";
import type { ConversationTurn } from "../../../../../packages/protocol/protocol.ts";
import type { RowMenuItem } from "../../components/RowMenu.tsx";
import { fetchPaneConversation } from "../../lib/api.ts";
import { useHiddenMachines } from "../../lib/hiddenMachines.ts";
import { useT, type Translate } from "../../lib/i18n.ts";
import { useSettings } from "../../lib/settings.ts";
import { pruneSidebarPins, sidebarPinKey } from "../../lib/sidebarPins.ts";
import { turnSegments } from "../../lib/workBlocks.ts";
import type { ForkSettings } from "../settings/settings.ts";
import { dropSpeech, dropSpeechUnless, queueSpeech, stopSpeech, unlockSpeech } from "./speech.ts";

type Speaking = Pick<ForkSettings, "readAloud" | "speakingAgents">;
type Update = ReturnType<typeof useSettings>["update"];

const speaks = (settings: Speaking, key: string): boolean =>
  settings.readAloud && settings.speakingAgents.includes(key);

/** An agent row menu's Speak replies switch (AgentSidebar's menu): only with Read aloud on. */
export function forkSpeakRepliesItem(key: string, settings: Speaking, update: Update, t: Translate): RowMenuItem[] {
  if (!settings.readAloud) return [];
  const on = speaks(settings, key);
  const flip = (keys: string[]): string[] => keys.includes(key) ? keys.filter((held) => held !== key) : [...keys, key];
  return [{
    id: "speak-replies", label: on ? t("Stop speaking replies") : t("Speak replies"), icon: on ? VolumeX : Volume2, checked: on,
    run: () => {
      // the tap is what lets later replies play with none (iOS)
      if (!on) unlockSpeech();
      update((current) => ({ speakingAgents: flip(current.speakingAgents) }));
    },
  }];
}

/** The speaker on the row of an agent that speaks its replies. */
export function ForkSpeaksMark({ pinKey }: { pinKey: string | undefined }) {
  const t = useT();
  const { settings } = useSettings();
  if (pinKey === undefined || !speaks(settings, pinKey)) return null;
  return <span className="agent-muted" title={t("Speaks replies")}><Volume2 aria-hidden="true" /><span className="visually-hidden">{t("Speaks replies")}</span></span>;
}

/**
 * The words read aloud for an agent turn, by SpeakButton under it and by an agent that speaks its replies, and their id:
 * only the turn's final message, the prose after its last work, not the progress notes between tool calls. A failed
 * request is not part of the reply: it is never spoken, so the button, which the row hides with it, and the agent agree.
 */
export function replyToSpeak(paneId: string, turn: ConversationTurn): { id: string; text: string } | null {
  const parts = turn.parts.filter((part) => part.kind !== "text" || part.failed !== true);
  const final = turnSegments(parts).filter((segment) => segment.kind === "answer").at(-1);
  const text = (final?.parts ?? []).map((part) => part.text).join("\n\n");
  return text.length === 0 ? null : { id: `${paneId}:${turn.ts ?? ""}:${text.length}`, text };
}

interface Pane { machineId: string; paneId: string; key: string }
/**
 * A turn end waiting for its transcript: `reply` stays undefined until it is read, null when there is none to speak.
 * `current` says whether it is still to be spoken: its agent has not worked again, nor stopped speaking.
 */
interface Slot { pane: Pane; current: () => boolean; reply?: { id: string; text: string } | null }

/** Whether `element` shows on the screen: in the window, in every box around it that clips, and on top at its middle. */
function onScreen(element: Element): boolean {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  left = Math.max(left, 0); top = Math.max(top, 0); right = Math.min(right, window.innerWidth); bottom = Math.min(bottom, window.innerHeight);
  for (let up = element.parentElement; up !== null && right > left && bottom > top; up = up.parentElement) {
    if (getComputedStyle(up).overflow === "visible") continue;
    const box = up.getBoundingClientRect();
    left = Math.max(left, box.left); top = Math.max(top, box.top); right = Math.min(right, box.right); bottom = Math.min(bottom, box.bottom);
  }
  if (right <= left || bottom <= top) return false;
  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  return hit !== null && element.contains(hit);
}

/**
 * Whether the listener sees who speaks: the page is in front, and the agent's chat shows (not its terminal, nor a
 * command peeked at over it).
 */
function inSight({ machineId, paneId }: Pane): boolean {
  if (document.hidden || !document.hasFocus()) return false;
  const owner = paneStorageId(machineId, paneId);
  return [...document.querySelectorAll(".terminal-stack.is-chat:not(.is-peek)")]
    .some((stack) => stack.getAttribute("data-pane-owner") === owner && onScreen(stack));
}

/** "Hey, it's Claude Code from ovis.": who speaks, when the listener cannot see it. In English, as the voice speaks only English. */
function introOf(machines: readonly Machine[], pane: Pane): string | null {
  const snapshot = machines.find((machine) => machine.id === pane.machineId)?.snapshot;
  const found = snapshot?.panes.find((candidate) => candidate.pane_id === pane.paneId);
  if (found?.agent == null || inSight(pane)) return null;
  const workspace = snapshot?.workspaces.find((place) => place.workspace_id === found.workspace_id)?.label;
  return workspace ? `Hey, it's ${agentDisplayName(found.agent)} from ${workspace}.` : `Hey, it's ${agentDisplayName(found.agent)}.`;
}

/**
 * Each agent's status as this page last saw it, and the turns that ended or began since. A PC that is not connected is
 * forgotten, so what was there when it connects again, as on load, is never a turn that ended.
 */
export function observeTurns(seen: ReadonlyMap<string, string>, machines: readonly Machine[]): { seen: Map<string, string>; ended: Pane[]; began: string[] } {
  const next = new Map<string, string>(), ended: Pane[] = [], began: string[] = [];
  for (const machine of machines) {
    if (machine.state !== "connected") continue;
    for (const pane of machine.snapshot?.panes ?? []) {
      if (pane.agent == null) continue;
      const key = sidebarPinKey(machine.id, pane.pane_id), status = pane.agent_status, before = seen.get(key);
      next.set(key, status);
      // blocked is a turn waiting on the user, not one that ended
      if (before === "working" && (status === "idle" || status === "done")) ended.push({ machineId: machine.id, paneId: pane.pane_id, key });
      else if (before !== undefined && before !== "working" && status === "working") began.push(key);
    }
  }
  return { seen: next, ended, began };
}

/** How often, and how far apart, the conversation is read again while it does not hold the ended turn yet. */
const READS = 3;
const READ_AGAIN_MS = 1500;

/** Speaks the replies of the agents switched on from the turn ends this page sees. Mounted once (useForkApp). */
export function useSpeakReplies(machines: readonly Machine[]): void {
  const { settings, update } = useSettings();
  const { readAloud, speakingAgents } = settings;
  const hidden = useHiddenMachines();
  const now = useRef({ settings, machines, turns: new Map<string, number>(), spoken: new Map<string, string>(), line: [] as Slot[] });
  now.current.settings = settings;
  now.current.machines = machines;
  const wanted = (key: string): boolean => speaks(now.current.settings, key);
  const seen = useRef(new Map<string, string>());
  // the head of the line goes to the read-aloud queue while its reply is read, in the order turns ended; a dropped turn
  // leaves its place at once, so the replies behind it never wait for its transcript
  const drain = (): void => {
    const { line } = now.current;
    while (line[0] !== undefined && (line[0].reply !== undefined || !line[0].current())) {
      const { pane: from, current: still, reply: done } = line.shift()!;
      if (done && still()) queueSpeech(from.key, done.id, done.text, now.current.settings.speechVoice, () => introOf(now.current.machines, from));
    }
  };

  useEffect(() => {
    const observed = observeTurns(seen.current, machines);
    seen.current = observed.seen;
    const { turns, spoken, line } = now.current;
    for (const key of observed.began) {
      turns.set(key, (turns.get(key) ?? 0) + 1);
      dropSpeech(key);
    }
    drain();
    for (const pane of observed.ended) {
      if (!wanted(pane.key)) continue;
      const turn = turns.get(pane.key) ?? 0;
      // a turn that was running when the page loaded began unseen: it is turn 0
      const current = () => (turns.get(pane.key) ?? 0) === turn && wanted(pane.key);
      // its place in the line is kept from now: a later turn end whose transcript comes first waits for it
      const slot: Slot = { pane, current };
      line.push(slot);
      void (async () => {
        for (let read = 0; read < READS && current(); read++) {
          if (read > 0) await new Promise((resolve) => setTimeout(resolve, READ_AGAIN_MS));
          const conversation = await fetchPaneConversation(pane.paneId, pane.machineId, { prompts: 1, fresh: true }).catch(() => null);
          if (!current()) return null;
          // the transcript may not hold the reply yet: its last turn is then the user's, or the reply already read
          const last = conversation?.turns.at(-1);
          const reply = last?.role === "assistant" ? replyToSpeak(pane.paneId, last) : null;
          if (reply === null || spoken.get(pane.key) === reply.id) continue;
          spoken.set(pane.key, reply.id);
          return reply;
        }
        return null;
      })().then((reply) => {
        slot.reply = reply;
        drain();
      });
    }
  }, [machines]);

  // a turn lined up or being read for an agent that stopped speaking is over: switched on again, it speaks its next one
  useEffect(() => {
    if (!readAloud) stopSpeech(); else dropSpeechUnless(wanted);
    const { turns, line } = now.current;
    for (const key of new Set(line.map(({ pane }) => pane.key))) if (!wanted(key)) turns.set(key, (turns.get(key) ?? 0) + 1);
    drain();
  }, [readAloud, speakingAgents]);

  // a gone pane's key leaves, so a pane that later takes its id starts as the others; a PC loading or hidden here is not judged
  useEffect(() => {
    if (speakingAgents.length === 0) return;
    const live = new Set(machines.flatMap((machine) => machine.snapshot?.panes.map((pane) => sidebarPinKey(machine.id, pane.pane_id)) ?? []));
    const on = pruneSidebarPins(speakingAgents, live, machines, hidden);
    if (on.length < speakingAgents.length) update({ speakingAgents: on });
  }, [machines, hidden, speakingAgents]);
}
