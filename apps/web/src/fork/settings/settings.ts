import { isPiVoice, type PiVoice } from "../../../../../packages/protocol/pi-voice.ts";
import { SPEECH_DEFAULT_VOICE, SPEECH_VOICES, type SpeechVoice } from "../../../../../packages/protocol/speech.ts";

import { KEY_BAR_FULL_ITEMS, type KeyBarItem } from "../../lib/keyBar.ts";

export const REPLY_ANIMATIONS = ["paragraph", "word"] as const;
export type ReplyAnimation = typeof REPLY_ANIMATIONS[number];

const legacyKeyBarItems: KeyBarItem[] = KEY_BAR_FULL_ITEMS.filter((item) => item.type === "key" || item.type === "modifier").flatMap((item): KeyBarItem[] =>
  item.type === "modifier" && item.modifier === "shift" ? [item, { type: "modifier", modifier: "super" }] : [item]);

/** Fork choices. New devices keep upstream's behavior. */
export interface ForkSettings {
  followOmarchy: boolean;
  speechVoice: SpeechVoice;
  liveVoice: PiVoice | "pi";
  squareCorners: boolean;
  moreViewToggle: boolean;
  foldSubAgents: boolean;
  hideBrand: boolean;
  piLiveVoice: boolean;
  replyAnimation: ReplyAnimation;
  computerView: boolean;
  readAloud: boolean;
  /** The agents (sidebarPinKey) that read their new replies aloud on this device (voice/speakReplies.tsx). */
  speakingAgents: string[];
  /**
   * KEEP ON UPSTREAM SYNC: shared across devices (`packages/protocol/fork/alerts.ts`).
   * Mutes every alert from any pane with `parent_pane_id` (hc / external orchestrator sub-agents),
   * unlike upstream's per-device `Task for another agent finished` which only quiets finishes of Ovis tasks.
   */
  muteSubAgents: boolean;
  notes: boolean;
}

export const FORK_DEFAULTS: ForkSettings = {
  followOmarchy: false,
  speechVoice: SPEECH_DEFAULT_VOICE, liveVoice: "pi",
  squareCorners: false, moreViewToggle: false,
  foldSubAgents: false, hideBrand: false,
  piLiveVoice: false, replyAnimation: "paragraph",
  computerView: false, readAloud: false, speakingAgents: [],
  muteSubAgents: true, notes: false,
};

export const FORK_SCOPE = {
  ...(Object.fromEntries(Object.keys(FORK_DEFAULTS).map((key) => [key, "device"])) as Record<keyof ForkSettings, "device">),
  muteSubAgents: "shared",
} as const;

export function sanitizeForkSettings(record: Record<string, unknown>): ForkSettings {
  const settings = { ...FORK_DEFAULTS };
  for (const key of Object.keys(FORK_DEFAULTS) as (keyof ForkSettings)[]) {
    if (key === "speechVoice" || key === "liveVoice" || key === "replyAnimation" || key === "speakingAgents") continue;
    settings[key] = typeof record[key] === "boolean" ? record[key] : FORK_DEFAULTS[key];
  }
  const keys = (list: unknown): string[] => Array.isArray(list) ? [...new Set(list.filter((key): key is string => typeof key === "string" && key.length > 0))] : [];
  settings.speakingAgents = keys(record["speakingAgents"]);
  settings.speechVoice = SPEECH_VOICES.find((voice) => voice === record["speechVoice"]) ?? FORK_DEFAULTS.speechVoice;
  settings.liveVoice = isPiVoice(record["liveVoice"]) ? record["liveVoice"] : FORK_DEFAULTS.liveVoice;
  settings.replyAnimation = REPLY_ANIMATIONS.find((mode) => mode === record["replyAnimation"]) ?? FORK_DEFAULTS.replyAnimation;
  return settings;
}

/** Only fork releases wrote these fields. Do not mistake an upstream record for a fork install. */
export function migrateForkSettings(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) return raw;
  const record = raw as Record<string, unknown>;
  if (!["contextCircle", "speechVoice", "liveVoice", "followOmarchy", "enterKey"].some((key) => Object.hasOwn(record, key))) return raw;
  const keyBarDefaults = Object.hasOwn(record, "keyBarItems") || Object.hasOwn(record, "keyBarExtras")
    ? {} : { keyBarItems: legacyKeyBarItems };
  // Once a new setting is explicit it always wins, including false and a reset to upstream defaults.
  return { ...keyBarDefaults, squareCorners: true, moreViewToggle: true,
    foldSubAgents: true, hideBrand: true,
    piLiveVoice: true, computerView: true, readAloud: true, notes: true, ...record };
}

/** Kept apart from the main record: an older upstream tab must not erase fork choices on save. */
const STORAGE_KEY = "ovis:fork-settings";
export function loadForkSettings(fallback: ForkSettings): ForkSettings {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    return typeof raw === "object" && raw !== null ? sanitizeForkSettings({ ...fallback, ...raw }) : fallback;
  } catch { return fallback; }
}

export function saveForkSettings(settings: ForkSettings): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeForkSettings({ ...settings })));
}

/** Attributes own all fork CSS; switching a feature off removes its styling immediately. */
export function applyForkSettings(settings: ForkSettings, root: HTMLElement): void {
  for (const key of Object.keys(FORK_DEFAULTS) as (keyof ForkSettings)[]) {
    if (typeof settings[key] === "boolean") root.dataset[`fork${key.charAt(0).toUpperCase()}${key.slice(1)}`] = String(settings[key]);
  }
}
