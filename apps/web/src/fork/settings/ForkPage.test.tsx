import { afterEach, beforeEach, expect, test } from "bun:test";
import { act } from "react";

import type { OmarchyTheme } from "../../../../../packages/protocol/omarchy-theme.ts";
import { AppearancePage } from "../../components/SettingsAppearancePage.tsx";
import { translate } from "../../lib/i18n.ts";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { rankByTitle, settingsPageEntries } from "../../lib/paletteSettings.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { receiveOmarchyTheme } from "./omarchyTheme.ts";
import { ForkPage } from "./SettingsRows.tsx";

let page: Page;
beforeEach(() => {
  page = openPage();
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, IntersectionObserver: page.window.IntersectionObserver });
});
afterEach(async () => {
  await act(async () => receiveOmarchyTheme(null));
  await page.close();
});

const sections = () => [...page.container.querySelectorAll("[data-section]")].map((group) => group.getAttribute("data-section"));
const follow = () => page.container.querySelector('[role="switch"][aria-label="Follow Omarchy"]');
const theme = { name: "catppuccin-latte", mode: "light", colors: {} } as unknown as OmarchyTheme;

test("the Fork page shows its four groups together, with no tabs", async () => {
  await page.render(<SettingsProvider><ForkPage /></SettingsProvider>);
  expect(sections()).toEqual(["fork-places", "fork-chat", "fork-agents", "fork-look"]);
  expect(page.container.querySelector('[aria-label="Fork"]')).toBeNull();
});

test("Follow Omarchy is in Fork → Look, not Appearance, once the device sends a theme", async () => {
  await page.render(<SettingsProvider><ForkPage /></SettingsProvider>);
  expect(follow()).toBeNull();
  await act(async () => receiveOmarchyTheme(theme));
  expect(follow()?.closest("[data-section]")?.getAttribute("data-section")).toBe("fork-look");

  await page.render(<SettingsProvider><AppearancePage /></SettingsProvider>);
  expect(follow()).toBeNull();
});

test("Follow Omarchy stays in Fork while on, so it can be turned off", async () => {
  page.window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ followOmarchy: true }));
  await page.render(<SettingsProvider><ForkPage /></SettingsProvider>);
  expect(follow()?.closest("[data-section]")?.getAttribute("data-section")).toBe("fork-look");
});

test.each(["Reply animation", "View toggle in More", "Follow Omarchy"])("the command palette finds the Fork page by %s", (query) => {
  const rows = settingsPageEntries((key, values) => translate("en", key, values))
    .map((entry) => ({ item: entry.id, title: entry.label, aliases: entry.aliases }));
  expect(rankByTitle(query, rows)).toContain("fork");
});
