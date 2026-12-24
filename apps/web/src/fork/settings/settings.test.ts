import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { migrateKeyBarItems } from "../../../../../packages/terminal/keyBar.ts";
import { loadSettings, PHONE_TABS_STORAGE_KEY, saveSettings } from "../../lib/settings.ts";
import { DEFAULT_SETTINGS } from "../../lib/settings-model.ts";
import { sanitizeSettings } from "../../lib/settings-sanitize.ts";

/** Defaults change only for new devices; existing fork installations keep their choices. */
describe("fork settings compatibility", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  let records: Map<string, string>;
  beforeEach(() => {
    records = new Map();
    Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: {
      getItem: (key: string) => records.get(key) ?? null,
      setItem: (key: string, value: string) => records.set(key, value),
      removeItem: (key: string) => records.delete(key),
    } } });
  });
  afterEach(() => {
    if (descriptor) Object.defineProperty(globalThis, "window", descriptor);
    else Reflect.deleteProperty(globalThis, "window");
  });

  it("uses upstream behavior on a new device", () => {
    expect(DEFAULT_SETTINGS.phoneTabs).toBe("row");
    expect(loadSettings().keyBarItems).not.toContainEqual({ type: "modifier", modifier: "super" });
    expect(loadSettings()).toMatchObject({ phoneTabs: "row",
      squareCorners: false, moreViewToggle: false, foldSubAgents: false, hideBrand: false,
      piLiveVoice: false,
      computerView: false, pullRequests: false, notes: false });
  });

  it("preserves implicit fork defaults without changing storage while loading", () => {
    const raw = JSON.stringify({ contextCircle: true, speechVoice: "george" });
    records.set("ovis:settings", raw);
    expect(loadSettings()).toMatchObject({ phoneTabs: "row",
      squareCorners: true, moreViewToggle: true, foldSubAgents: true, hideBrand: true,
      piLiveVoice: true,
      computerView: true, pullRequests: true, notes: true });
    expect(loadSettings().keyBarItems).toContainEqual({ type: "modifier", modifier: "super" });
    expect(records.get("ovis:settings")).toBe(raw);
    expect(records.size).toBe(1);
  });

  it("gives a migrated device upstream's phone tabs and keeps one it chose", () => {
    records.set("ovis:settings", JSON.stringify({ speechVoice: "george" }));
    expect(loadSettings()).toMatchObject({ phoneTabs: "row", squareCorners: true });
    records.set("ovis:settings", JSON.stringify({ speechVoice: "george", phoneTabs: "header" }));
    expect(loadSettings().phoneTabs).toBe("header");
    records.set("ovis:settings", JSON.stringify({ speechVoice: "george" }));
    records.set(PHONE_TABS_STORAGE_KEY, JSON.stringify("header"));
    expect(loadSettings().phoneTabs).toBe("header");
  });

  it("ignores retired read aloud settings, still migrates a record only speechVoice marks, and drops them on save", () => {
    const retired = { speechVoice: "george", readAloud: true, speakingAgents: ["pc:a"] };
    records.set("ovis:settings", JSON.stringify(retired));
    records.set("ovis:fork-settings", JSON.stringify({ notes: false, ...retired }));
    const settings = loadSettings();
    expect(settings).toMatchObject({ squareCorners: true, piLiveVoice: true, computerView: true, notes: false });
    expect(saveSettings(settings)).toBe(true);
    for (const record of [settings, JSON.parse(records.get("ovis:settings")!), JSON.parse(records.get("ovis:fork-settings")!)]) {
      for (const key of Object.keys(retired)) expect(record).not.toHaveProperty(key);
    }
    expect(loadSettings()).toEqual(settings);
  });

  it("ignores retired live voice settings, still migrates a record only liveVoice marks, and drops them on save", () => {
    const retired = { liveVoice: "cedar", piLiveVoice: false };
    records.set("ovis:settings", JSON.stringify(retired));
    records.set("ovis:fork-settings", JSON.stringify({ notes: false, ...retired }));
    const settings = loadSettings();
    expect(settings).toMatchObject({ squareCorners: true, computerView: true, notes: false });
    expect(saveSettings(settings)).toBe(true);
    for (const record of [settings, JSON.parse(records.get("ovis:settings")!), JSON.parse(records.get("ovis:fork-settings")!)]) {
      for (const key of Object.keys(retired)) expect(record).not.toHaveProperty(key);
    }
    expect(loadSettings()).toEqual(settings);
  });

  it.each([{ extras: ["home-end"] }, { extras: [] }] as const)("preserves an extras-only fork key bar: %j", ({ extras }) => {
    records.set("ovis:settings", JSON.stringify({ contextCircle: true, keyBarExtras: extras }));
    expect(loadSettings().keyBarItems).toEqual([
      { type: "control", control: "direct" },
      { type: "control", control: "paste" },
      { type: "control", control: "attach" },
      ...migrateKeyBarItems(extras),
    ]);
  });

  it.each([{ navigation: "rail" }, { navigation: "footer" }, { inboxFooter: true }])("ignores retired Places settings and drops them on save: %j", (retired) => {
    records.set("ovis:settings", JSON.stringify({ speechVoice: "george", ...retired }));
    records.set("ovis:fork-settings", JSON.stringify({ notes: false, ...retired }));
    const settings = loadSettings();
    expect(settings.notes).toBe(false);
    expect(saveSettings(settings)).toBe(true);
    for (const record of [settings, JSON.parse(records.get("ovis:settings")!), JSON.parse(records.get("ovis:fork-settings")!)]) {
      expect(record).not.toHaveProperty("navigation");
      expect(record).not.toHaveProperty("inboxFooter");
    }
  });

  it("ignores a saved Pi model picker, Composer extras, Context circle or Animated replies choice and keeps the rest", () => {
    records.set("ovis:settings", JSON.stringify({ language: "en", contextCircle: false, chatMotion: true, piModelPicker: true, composerExtras: true }));
    records.set("ovis:fork-settings", JSON.stringify({ piModelPicker: true, composerExtras: false, computerView: true }));
    const settings = loadSettings();
    expect(settings).toMatchObject({ computerView: true, replyAnimation: "paragraph" });
    expect(Object.hasOwn(settings, "contextCircle")).toBe(false);
    expect(Object.hasOwn(settings, "chatMotion")).toBe(false);
    expect(Object.hasOwn(settings, "piModelPicker")).toBe(false);
    expect(Object.hasOwn(settings, "composerExtras")).toBe(false);
  });

  it("ignores retired Pixel office, Speak everyone and Friends settings on load", () => {
    records.set("ovis:settings", JSON.stringify({ contextCircle: true, agentFriends: true, agentsView: "office" }));
    records.set("ovis:fork-settings", JSON.stringify({
      agentFriends: true, agentsView: "office", friendBadge: true, officeThisWorkspace: true, officeFullHeight: true,
      piPetsFollowModel: true, speakEveryone: true, mutedAgents: ["pc:a"], computerView: true,
    }));
    const settings = loadSettings();
    expect(settings.computerView).toBe(true);
    for (const retired of ["agentFriends", "agentsView", "friendBadge", "officeThisWorkspace", "officeFullHeight", "piPetsFollowModel", "speakEveryone", "mutedAgents"]) {
      expect(Object.hasOwn(settings, retired)).toBe(false);
    }
  });

  it("keeps explicit choices through saving, reload and reset", () => {
    records.set("ovis:settings", JSON.stringify({ contextCircle: false, phoneTabs: "header", squareCorners: false, pullRequests: false }));
    records.set(PHONE_TABS_STORAGE_KEY, JSON.stringify("row"));
    const settings = loadSettings();
    expect(settings).toMatchObject({ phoneTabs: "row", squareCorners: false, moreViewToggle: true, pullRequests: false, showPullRequests: true });
    expect(saveSettings(settings)).toBe(true);
    records.set("ovis:settings", JSON.stringify({ language: "en" }));
    expect(loadSettings()).toMatchObject({ squareCorners: false, moreViewToggle: true, pullRequests: false });
    expect(saveSettings(settings)).toBe(true);
    expect(loadSettings()).toEqual(settings);
    expect(saveSettings(DEFAULT_SETTINGS)).toBe(true);
    expect(loadSettings()).toMatchObject({ phoneTabs: "row", squareCorners: false, moreViewToggle: false, pullRequests: false });
  });

  it("keeps the reply animation choice on this device and resets it to paragraphs", () => {
    expect(loadSettings().replyAnimation).toBe("paragraph");
    expect(saveSettings({ ...DEFAULT_SETTINGS, replyAnimation: "word" })).toBe(true);
    records.set("ovis:settings", JSON.stringify({ language: "en" }));
    expect(loadSettings().replyAnimation).toBe("word");
    expect(saveSettings(DEFAULT_SETTINGS)).toBe(true);
    expect(loadSettings().replyAnimation).toBe("paragraph");
    expect(sanitizeSettings({ replyAnimation: "invalid" }).replyAnimation).toBe("paragraph");
  });

  it("does not apply the migration to an upstream record or accept malformed switches", () => {
    records.set("ovis:settings", JSON.stringify({ theme: "dark", phoneTabs: "row" }));
    expect(loadSettings()).toMatchObject({ phoneTabs: "row", squareCorners: false });
    expect(sanitizeSettings({ squareCorners: "true", piLiveVoice: 1 })).toMatchObject({ squareCorners: false, piLiveVoice: false });
  });
});
