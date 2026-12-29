import { useSyncExternalStore } from "react";
import { fields, notifySettings, saved, settingsVersion, subscribeSettings } from "../settings.ts";
import { applyForkSettings, loadForkSettings, migrateForkSettings, sanitizeForkSettings, saveForkSettings, type ForkSettings } from "./preferences.ts";

export const deviceChoices = (): ForkSettings => loadForkSettings(sanitizeForkSettings(fields(migrateForkSettings(saved("ovis:settings")))));
export const useDeviceChoices = (): ForkSettings => { useSyncExternalStore(subscribeSettings, settingsVersion); return deviceChoices(); };
export const drawFork = (): void => applyForkSettings(deviceChoices(), document.documentElement);

export function keepFork<K extends keyof ForkSettings>(name: K, value: ForkSettings[K]): void {
  try { saveForkSettings({ ...deviceChoices(), [name]: value }); } catch { return; }
  drawFork();
  notifySettings();
}
