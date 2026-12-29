import { afterEach, beforeEach, expect, it } from "bun:test";
import { openPage, type Page } from "../../bridge/lib/page.fixture.ts";
import { FORK_STORAGE } from "./preferences.ts";

// The client reads `window` as it loads.
const loading = openPage();
loading.setGlobals({ matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
const { deviceChoices, keepFork } = await import("./device-choices.ts");
const { keepMinutes } = await import("./desktop.tsx");
await loading.close();

let page: Page, records: Map<string, string>;
beforeEach(() => {
  records = new Map();
  page = openPage();
  page.setGlobals({ localStorage: { getItem: (key: string) => records.get(key) ?? null, setItem: (key: string, value: string) => records.set(key, value), removeItem: (key: string) => records.delete(key) } });
  Object.defineProperty(page.window, "localStorage", { configurable: true, value: localStorage });
});
afterEach(() => page.close());

it("uses upstream behavior on a new device and for an upstream record", () => {
  const off = { squareCorners: false, moreViewToggle: false, foldSubAgents: false, hideBrand: false, computerView: false, pullRequests: false, notes: false, followOmarchy: false, replyAnimation: "paragraph" };
  expect(deviceChoices()).toMatchObject(off);
  records.set("ovis:settings", JSON.stringify({ theme: "dark" }));
  expect(deviceChoices()).toMatchObject(off);
});

it("keeps an older fork install's implicit choices without writing storage", () => {
  records.set("ovis:settings", JSON.stringify({ contextCircle: true, speechVoice: "george" }));
  expect(deviceChoices()).toMatchObject({ squareCorners: true, moreViewToggle: true, foldSubAgents: true, hideBrand: true, computerView: true, pullRequests: true, notes: true });
  expect(records.size).toBe(1);
});

it("lets an explicit choice win over the migrated record, through a save and reload", () => {
  records.set("ovis:settings", JSON.stringify({ contextCircle: false, squareCorners: false, pullRequests: false }));
  expect(deviceChoices()).toMatchObject({ squareCorners: false, pullRequests: false, notes: true });
  keepFork("replyAnimation", "word");
  records.set("ovis:settings", JSON.stringify({ language: "en" }));
  expect(deviceChoices()).toMatchObject({ squareCorners: false, pullRequests: false, notes: true, replyAnimation: "word" });
  expect(records.has(FORK_STORAGE)).toBe(true);
});

it("ignores retired fields and malformed switches in the fork record", () => {
  records.set(FORK_STORAGE, JSON.stringify({ agentFriends: true, navigation: "rail", computerView: 1, replyAnimation: "invalid", notes: true }));
  const settings = deviceChoices();
  expect(settings).toMatchObject({ computerView: false, replyAnimation: "paragraph", notes: true });
  expect(Object.hasOwn(settings, "agentFriends")).toBe(false);
  expect(Object.hasOwn(settings, "navigation")).toBe(false);
});

it("keeps how long an older Computer view stayed connected out of sight, else 2 minutes", () => {
  records.set("ovis:computer:pc%201", JSON.stringify({ keep: "10" }));
  records.set("ovis:computer:other", JSON.stringify({ keep: "0" }));
  records.set("ovis:computer:odd", JSON.stringify({ keep: "7" }));
  records.set("ovis:computer:bad", "{not json");
  expect([keepMinutes("pc 1"), keepMinutes("other"), keepMinutes("odd"), keepMinutes("bad"), keepMinutes("none")]).toEqual([10, 0, 2, 2, 2]);
});
