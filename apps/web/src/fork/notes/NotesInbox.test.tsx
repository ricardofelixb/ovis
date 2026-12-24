import { afterEach, beforeEach, expect, test } from "bun:test";
import { act } from "react";
import type { Note } from "../../../../../packages/protocol/fork/notes.ts";
import { actUntil, openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { setPlace } from "../navigation/place.ts";
import { forgetPlaceLists } from "../navigation/placeList.ts";
import { closeNote, forgetNotes, NotesInbox, NotesPane, openNote } from "./NotesInbox.tsx";

let page: Page;
beforeEach(() => { page = openPage(); forgetNotes(); });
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

const button = (name: string) => [...page.container.querySelectorAll("button")].find((node) => node.textContent === name);
const LIST_KEY = "ovis:fork-list:notes";

test("the list is kept on the device without the notes' text, and draws at once on the next visit", async () => {
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async () => Response.json({ notes: [{ ...note("", "Todo", 4), text: "a private line" }] }) });
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /></SettingsProvider>);
  const stored = window.localStorage.getItem(LIST_KEY)!;
  expect(stored).toContain("Todo");
  expect(stored).not.toContain("a private line");

  // a reload: nothing in memory, the kept list still on the device
  await page.render(null);
  forgetNotes();
  window.localStorage.setItem(LIST_KEY, stored);
  page.setGlobals({ fetch: () => new Promise<Response>(() => {}) });
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /></SettingsProvider>);
  expect(page.one(".fork-github-row-title").textContent).toBe("Todo");
});

test("a first read shows placeholder rows, and Try again reads after it fails", async () => {
  let fails = true;
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async () => fails ? Response.json({}, { status: 500 }) : Response.json({ notes: [note("", "Todo", 4)] }) });
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /></SettingsProvider>);
  await actUntil(() => button("Try again") !== undefined);
  fails = false;
  await act(async () => button("Try again")!.click());
  await actUntil(() => page.container.querySelector(".fork-github-row-title") !== null);
  expect(page.one(".fork-github-row-title").textContent).toBe("Todo");
});

test("a note the device may no longer read takes the kept list with it", async () => {
  let refused = false;
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async () => refused ? Response.json({}, { status: 403 }) : Response.json({ notes: [note("", "Todo", 4)] }) });
  window.localStorage.setItem("ovis:settings", JSON.stringify({ notes: true }));
  setPlace("notes");
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /><NotesPane wide watching={false} /></SettingsProvider>);
  expect(window.localStorage.getItem(LIST_KEY)).toContain("Todo");
  refused = true;
  await act(async () => page.one<HTMLButtonElement>(".fork-github-summary").click());
  await actUntil(() => window.localStorage.getItem(LIST_KEY) === "null");
  await act(async () => { closeNote(); setPlace("workspaces"); });
});

test("a note on its way when the list is refused stays off the screen", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify([note("", "Todo", 4)]));
  window.localStorage.setItem("ovis:settings", JSON.stringify({ notes: true }));
  let list: (reply: Response) => void = () => {}, body: (reply: Response) => void = () => {};
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: (url: string) => new Promise<Response>((resolve) => { if (url === "/api/fork/notes") list = resolve; else body = resolve; }) });
  setPlace("notes");
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /><NotesPane wide watching={false} /></SettingsProvider>);
  await act(async () => page.one<HTMLButtonElement>(".fork-github-summary").click());
  await act(async () => list(Response.json({}, { status: 403 })));
  await act(async () => body(Response.json({ path: "Todo.md", updated_at: "2026-01-04T00:00:00Z", text: "a private line" })));
  await actUntil(() => page.one(".fork-note").textContent.includes("Could not read this note"));
  expect(page.container.textContent).not.toContain("a private line");
  await act(async () => { closeNote(); setPlace("workspaces"); });
});

test("a sign-out waits for a note's last save, and its text is not kept", async () => {
  window.localStorage.setItem("ovis:settings", JSON.stringify({ notes: true }));
  const saved: string[] = [];
  let accept: () => void = () => {};
  let fails = true;
  let keepalive: boolean | undefined;
  let read: Promise<Response> | null = null;
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async (url: string, init?: RequestInit) => {
    if (url === "/api/fork/notes") return Response.json({ notes: [note("", "Todo", 4)] });
    if (init?.method === "PUT") { saved.push(url); keepalive = init.keepalive; if (fails) return Response.json({}, { status: 503 }); await new Promise<void>((resolve) => { accept = resolve; }); return Response.json({ path: "Todo.md", updated_at: "2026-01-05T00:00:00Z", text: "a private line" }); }
    return read ?? Response.json({ path: "Todo.md", updated_at: "2026-01-04T00:00:00Z", text: "" });
  } });
  setPlace("notes");
  const view = <SettingsProvider><NotesInbox wide watching={false} /><NotesPane wide watching={false} /></SettingsProvider>;
  await page.render(view);
  await act(async () => page.one<HTMLButtonElement>(".fork-github-summary").click());
  await actUntil(() => page.container.querySelector(".ProseMirror") !== null);
  const editor = (page.one(".ProseMirror") as HTMLElement & { editor: { commands: { insertContent(text: string): void } } }).editor;
  await act(async () => editor.commands.insertContent("a private line"));
  // its autosave fails, and nothing more is typed
  await actUntil(() => page.one(".fork-note").textContent.includes("Not saved"));
  saved.length = 0;
  fails = false;
  let ready = false;
  let left: Promise<void> = Promise.resolve();
  await act(async () => { left = forgetPlaceLists().then(() => { ready = true; }); });
  await actUntil(() => saved.length === 1);
  // the sign-in ends only once the PC has the note
  expect(ready).toBe(false);
  expect(keepalive ?? false).toBe(false);
  await act(async () => { accept(); await left; });
  expect(saved).toHaveLength(1);
  read = new Promise<Response>(() => {});
  await act(async () => setPlace("notes"));
  await act(async () => openNote("Todo.md"));
  expect(page.container.textContent).not.toContain("a private line");
  expect(page.container.querySelector(".fork-note .skeleton")).not.toBeNull();
  await act(async () => { closeNote(); setPlace("workspaces"); });
});

const at = (text: string) => ({ path: "Todo.md", updated_at: "2026-01-05T00:00:00Z", text });
/** Notes whose saves, and reads once held, wait for the test's answer; `open` opens the one note and types into it. */
async function slowNotes() {
  window.localStorage.setItem("ovis:settings", JSON.stringify({ notes: true }));
  const saves: { text: string; answer(this: void, reply: Response): void }[] = [];
  const reads: { hold: boolean; answer(this: void, reply: Response): void } = { hold: false, answer: () => {} };
  page.setGlobals({ ResizeObserver: page.window.ResizeObserver, fetch: async (url: string, init?: RequestInit) => {
    if (url === "/api/fork/notes") return Response.json({ notes: [note("", "Todo", 4)] });
    if (init?.method === "PUT") return new Promise<Response>((answer) => { saves.push({ text: (JSON.parse(init.body as string) as { text: string }).text, answer }); });
    return reads.hold ? new Promise<Response>((answer) => { reads.answer = answer; }) : Response.json(at(""));
  } });
  setPlace("notes");
  await page.render(<SettingsProvider><NotesInbox wide watching={false} /><NotesPane wide watching={false} /></SettingsProvider>);
  const open = async () => {
    await act(async () => page.one<HTMLButtonElement>(".fork-github-summary").click());
    await actUntil(() => page.container.querySelector(".ProseMirror") !== null);
    const { editor } = page.one(".ProseMirror") as HTMLElement & { editor: { commands: { insertContent(text: string): void } } };
    return (text: string) => act(async () => { editor.commands.insertContent(text); });
  };
  return { saves, reads, open };
}

test("an older save that fails after a newer one is saved does not come back over it", async () => {
  const { saves, open } = await slowNotes();
  const type = await open();
  await type("old");
  await actUntil(() => saves.length === 1);
  await type(" plus new");
  await actUntil(() => saves.length === 2);
  await act(async () => saves[1]!.answer(Response.json(at(saves[1]!.text))));
  await act(async () => saves[0]!.answer(Response.json({}, { status: 503 })));
  await act(async () => forgetPlaceLists());
  expect(saves.map(({ text }) => text.trim())).toEqual(["old", "old plus new"]);
});

test("a refresh that ends while a save is on its way does not hide that the save failed", async () => {
  const { saves, reads, open } = await slowNotes();
  await open();
  await act(async () => closeNote());
  reads.hold = true;
  const type = await open();
  await type("an edit");
  await actUntil(() => saves.length === 1);
  await act(async () => reads.answer(Response.json(at(""))));
  await act(async () => saves[0]!.answer(Response.json({}, { status: 503 })));
  expect(page.one(".fork-note").textContent).toContain("Not saved");
  await act(async () => { void forgetPlaceLists(); });
  expect(saves.map(({ text }) => text.trim())).toEqual(["an edit", "an edit"]);
  await act(async () => saves[1]!.answer(Response.json(at("an edit"))));
});
