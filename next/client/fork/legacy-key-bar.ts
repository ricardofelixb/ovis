import { KEY_BAR_FULL_ITEMS, type KeyBarItem } from "../../../packages/terminal/keyBar.ts";
import { migrateForkSettings } from "./preferences.ts";

/** Apart from preferences.ts, to keep the terminal's key list out of the first load. */
const legacyKeyBarItems: KeyBarItem[] = KEY_BAR_FULL_ITEMS.filter((item) => item.type === "key" || item.type === "modifier").flatMap((item): KeyBarItem[] =>
  item.type === "modifier" && item.modifier === "shift" ? [item, { type: "modifier", modifier: "super" }] : [item]);

/** A fork install that never arranged its key bar keeps the fork's, with Super. */
export function migrateForkKeyBar(raw: unknown): unknown {
  const migrated = migrateForkSettings(raw);
  if (migrated === raw) return raw;
  const record = migrated as Record<string, unknown>;
  return Object.hasOwn(record, "keyBarItems") || Object.hasOwn(record, "keyBarExtras") ? record : { keyBarItems: legacyKeyBarItems, ...record };
}
