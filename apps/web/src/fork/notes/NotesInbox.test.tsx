import { afterEach, beforeEach, expect, test } from "bun:test";
import type { Note } from "../../../../../packages/protocol/fork/notes.ts";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { NotesInbox } from "./NotesInbox.tsx";

let page: Page;
beforeEach(() => { page = openPage(); });
afterEach(() => page.close());

const note = (folder: string, title: string, day: number): Note =>
  ({ path: folder === "" ? `${title}.md` : `${folder}/${title}.md`, title, folder, updated_at: `2026-01-0${day}T00:00:00Z`, text: "" });

test("lists every note once, in the server's order, with its folder as a prefix", async () => {
  // newest first, as the server sends them
  const notes = [note("Agents", "Follow-ups", 5), note("", "Todo", 4), note("Agents/checkout", "Lessons", 3), note("checkout-api", "Release list", 2), note("", "Ideas", 1)];
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async () => Response.json({ notes }) });
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /></SettingsProvider>);

  const rows = [...page.one(".inbox-scroll > ul").querySelectorAll("li")].map((row) => ({
    title: row.querySelector(".fork-github-row-title")!.textContent,
    folder: row.querySelector(".fork-github-row-sub")!.textContent.split(" · ").slice(0, -1).join(" · "),
  }));
  expect(rows).toEqual(notes.map(({ title, folder }) => ({ title, folder })));
  expect(page.container.querySelectorAll(".inbox-scroll :is(section, h3)")).toHaveLength(0);
});
