import { afterEach, beforeEach, expect, jest, setSystemTime, test } from "bun:test";
import { act, useState } from "react";
import type { WorktreeListing } from "../../../../../packages/protocol/protocol.ts";
import { createGithubFilesReader } from "../../../../host/fork/routes/github.ts";
import { GitHubPage } from "../../components/SettingsGitHubPage.tsx";
import { Markdown } from "../../components/Markdown.tsx";
import { actUntil, openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { closeGithubPull, ForkGithubPane, GithubInbox, refreshGithubListing } from "./GithubInbox.tsx";
import { openPullLink, setPullLinkOpener } from "./pullLinks.ts";
import { ForkPlaceButtons, ForkPlacePane, ForkPlaceSection } from "../navigation/Places.tsx";
import { setPlace } from "../navigation/place.ts";
import { forgetPlaceLists } from "../navigation/placeList.ts";
import { closeNote } from "../notes/NotesInbox.tsx";
import { ForkPage } from "../settings/SettingsRows.tsx";

let page: Page;
const saved = new Map<string, PropertyDescriptor | undefined>();
let calls = 0;
let payload: unknown;
let responseCode = 200;
beforeEach(() => {
  for (const key of ["fetch", "cancelAnimationFrame", "ResizeObserver"]) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  page = openPage();
  Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: () => {} });
  Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, value: page.window.ResizeObserver });
  // the page's popstate listener is bound to the window it was loaded with, not this page's: keep the phone's
  // pull request off this page's history, so closing it closes it at once
  Object.defineProperty(page.window.history, "pushState", { configurable: true, value: () => {} });
  calls = 0; responseCode = 200;
  payload = { accounts: ["me"], review: [{ repository: "owner/repo", number: 1, title: "Fix this", url: "https://github.com/owner/repo/pull/1", branch: "topic", checks: "failing", review: "review_required", workspace_id: "w1" }], yours: [] };
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (url.startsWith(DETAIL)) return detailUnread();
    calls++; expect(url).toBe("/api/fork/github/pulls"); return Response.json(payload, { status: responseCode });
  } });
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: true }));
  refreshGithubListing();
  setPlace("workspaces");
});
afterEach(async () => {
  setSystemTime();
  await page.close();
  closeGithubPull();
  closeNote();
  setPullLinkOpener(null);
  for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key); }
});
// A pull request's page reads its detail; these tests are about the list and Checkout, so it stays unread.
const DETAIL = "/api/fork/github/pull?";
const detailUnread = () => Response.json({ error: { code: "gh_failed", message: "Unread" } }, { status: 409 });
const saysName = (node: Node, name: string): boolean => [...node.childNodes].some((child) => child.nodeType === 3 ? child.nodeValue === name : saysName(child, name));
const button = (name: string) => [...page.container.querySelectorAll("button")].find((node) => node.getAttribute("aria-label") === name || saysName(node, name))!;
const click = (name: string) => act(async () => button(name).click());
const unmount = () => page.render(null);

const checkoutListing = (sourceId: string | null = "w1"): WorktreeListing => ({
  source: { repo_key: "repo", repo_name: "repo", repo_root: "/repo", source_checkout_path: sourceId ? "/repo" : "/linked", source_workspace_id: sourceId },
  worktrees: [{ path: "/pr", branch: "topic", label: "topic", is_linked_worktree: true, is_bare: false, is_detached: false, is_prunable: false, open_workspace_id: null }],
});
function checkoutApi(listings: WorktreeListing[], replies: Record<string, unknown> = {}) {
  const requests: { path: string; body?: unknown }[] = [];
  let reads = 0;
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (path: string, init?: RequestInit) => {
    if (path.startsWith(DETAIL)) return detailUnread();
    requests.push({ path, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined });
    if (path === "/api/fork/github/pulls") return Response.json(payload);
    if (path === "/api/worktree/list?workspace_id=w1") return Response.json(listings[Math.min(reads++, listings.length - 1)]);
    expect(Object.hasOwn(replies, path)).toBe(true);
    return Response.json(replies[path]);
  } });
  return requests;
}
const detailOf = (number: number, over: Record<string, unknown> = {}) => ({ repository: "owner/repo", number, url: `https://github.com/owner/repo/pull/${number}`, title: "Fix this", body: "", state: "open", draft: false, author: "me", created_at: "2026-01-01", updated_at: "2026-01-01", head: "topic", base: "main", fork: false, additions: 1, deletions: 0, changed_files: 1, commits: 1, checks: { passing: 0, failing: 0, pending: 0, skipped: 0 }, check_list: [], merge: "clean", review: "none", reviewers: [], labels: [], head_sha: "a".repeat(40), viewer: "me", can_write: false, merge_methods: [], conversation: [], files: [{ path: "a.txt", additions: 1, deletions: 0, change: "modified" }], ...over });
/** The wide layout: the list, and the page it opens beside it. */
async function wideGithub(watching = false, onOpened = (_opened: unknown) => {}) {
  setPlace("github");
  await page.render(<SettingsProvider><GithubInbox wide watching={watching} onOpened={onOpened} /><ForkGithubPane wide watching={watching} onOpened={onOpened} /></SettingsProvider>);
}
async function openPull(onOpened = (_opened: unknown) => {}, watching = false) {
  await wideGithub(watching, onOpened);
  await click("Fix this");
}
async function closeAll() { await unmount(); await act(async () => closeGithubPull()); }

test("opens phone PR fullscreen outside the drawer and restores list scroll on Back", async () => {
  const scrollTo = (top: number) => { const host = page.one(".inbox-scroll"); host.scrollTop = top; host.dispatchEvent(new page.window.Event("scroll") as unknown as Event); };
  function PhoneHost() {
    const [drawerOpen, setDrawerOpen] = useState(true);
    return <SettingsProvider>
      <div className="drawer" data-open={drawerOpen ? "true" : "false"}>
        <ForkPlaceSection wide={false} drawerOpen={drawerOpen} watching={false} onOpenItem={() => setDrawerOpen(false)} onOpened={() => {}}>
          <div className="workspaces" />
        </ForkPlaceSection>
      </div>
      <div className="main">
        <ForkPlacePane wide={false} watching={false} onOpenList={() => setDrawerOpen(true)} onOpened={() => {}} />
      </div>
    </SettingsProvider>;
  }
  setPlace("github");
  await page.render(<PhoneHost />);
  scrollTo(250);
  await act(async () => {
    button("Fix this").click();
    await import("./GithubPull.tsx");
  });
  expect(page.one(".drawer").getAttribute("data-open")).toBe("false");
  expect(page.container.querySelector(".drawer .fork-github-pull")).toBeNull();
  expect(page.container.querySelector(".main .fork-github-pane .fork-github-pull")).not.toBeNull();
  await click("Back");
  expect(page.one(".drawer").getAttribute("data-open")).toBe("true");
  expect(page.container.querySelector(".main .fork-github-pane")).toBeNull();
  expect(page.one(".inbox-scroll").scrollTop).toBe(250);
  scrollTo(320);
  await click("Fix this");
  expect(page.one(".drawer").getAttribute("data-open")).toBe("false");
  await click("Back");
  expect(page.one(".drawer").getAttribute("data-open")).toBe("true");
  expect(page.one(".inbox-scroll").scrollTop).toBe(320);
});

test("opens phone note fullscreen outside the drawer and returns to the notes list on Back", async () => {
  window.localStorage.setItem("ovis:settings", JSON.stringify({ notes: true }));
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (url === "/api/fork/notes") return Response.json({ notes: [{ path: "todo.md", title: "Todo", folder: "", updated_at: "2026-01-01T00:00:00Z", text: "buy milk" }] });
    if (url.startsWith("/api/fork/notes/file?")) return Response.json({ path: "todo.md", updated_at: "2026-01-01T00:00:00Z", text: "buy milk" });
    return Response.json(payload);
  } });
  function PhoneHost() {
    const [drawerOpen, setDrawerOpen] = useState(true);
    return <SettingsProvider>
      <div className="drawer" data-open={drawerOpen ? "true" : "false"}>
        <ForkPlaceSection wide={false} drawerOpen={drawerOpen} watching={false} onOpenItem={() => setDrawerOpen(false)} onOpened={() => {}}>
          <div className="workspaces" />
        </ForkPlaceSection>
      </div>
      <div className="main">
        <ForkPlacePane wide={false} watching={false} onOpenList={() => setDrawerOpen(true)} onOpened={() => {}} />
      </div>
    </SettingsProvider>;
  }
  setPlace("notes");
  await page.render(<PhoneHost />);
  await click("Todo");
  expect(page.one(".drawer").getAttribute("data-open")).toBe("false");
  expect(page.container.querySelector(".drawer .fork-note")).toBeNull();
  expect(page.container.querySelector(".main .fork-notes-pane .fork-note")).not.toBeNull();
  await click("Back");
  expect(page.one(".drawer").getAttribute("data-open")).toBe("true");
  expect(page.container.querySelector(".main .fork-notes-pane")).toBeNull();
  expect(page.container.querySelector(".drawer .fork-notes")).not.toBeNull();
});

test("reloads open file patches when a cached PR receives a new head", async () => {
  (payload as { review: { url: string }[] }).review[0]!.url = "https://github.com/owner/repo/pull/9876";
  let detailReads = 0, patchReads = 0;
  let patch = "old head";
  const received: string[] = [];
  const readFiles = createGithubFilesReader(async (args) => {
    if (args[1] === "token") return { code: 0, stdout: "test-token", stderr: "" };
    patchReads++;
    return { code: 0, stdout: JSON.stringify({ files: [{ filename: "a.txt", patch: `@@ -1 +1 @@\n-original\n+${patch}` }] }), stderr: "" };
  }, () => 0);
  let resolveDetail: (response: Response) => void = () => {};
  const detail = detailOf(9876);
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (url.startsWith("/api/fork/github/pull/files?")) {
      const params = new URL(url, "http://localhost").searchParams;
      const files = await readFiles("owner/repo", 1, "me", params.get("head") ?? "", params.get("base") ?? "");
      received.push(files[0]?.patch ?? "");
      // Rendering the diff needs browser workers; the assertion above captures the real server patch.
      return Response.json({ files: files.map((file) => ({ ...file, patch: null })) });
    }
    if (url.startsWith(DETAIL)) { detailReads++; return detailReads === 1 ? Response.json(detail) : new Promise<Response>((resolve) => { resolveDetail = resolve; }); }
    return Response.json(payload);
  } });
  await openPull();
  await click("Files 1");
  await click("Expand all");
  expect(patchReads).toBe(1);
  await closeAll();
  // read a moment ago, the page is not read again; later it is
  await openPull();
  expect(detailReads).toBe(1);
  await closeAll();
  setSystemTime(Date.now() + 6000);
  await openPull();
  expect(detailReads).toBe(2);
  expect(button("Collapse all")).toBeDefined();
  patch = "new head";
  await act(async () => { resolveDetail(Response.json({ ...detail, head_sha: "b".repeat(40) })); });
  expect(received[1]).toContain("new head");
  expect(patchReads).toBe(2);
  expect(button("Collapse all")).toBeDefined();
});

test("opens an existing same-repository worktree without fetching or creating a branch", async () => {
  const opened = { workspace_id: "fork", pane_id: "p1", path: "/pr", branch: "topic", already_open: true };
  const requests = checkoutApi([checkoutListing()], { "/api/worktree/open": opened });
  let result: unknown;
  await openPull((next) => { result = next; });
  expect(button("Checkout")).toBeDefined();
  await click("Checkout");
  expect(result).toEqual(opened);
  expect(requests.filter((request) => request.body)).toEqual([{ path: "/api/worktree/open", body: { workspace_id: "w1", path: "/pr" } }]);
});

test("fork PRs offer only GitHub, even when an unrelated local branch has the same name", async () => {
  (payload as { review: { fork: boolean }[] }).review[0]!.fork = true;
  for (const worktrees of [checkoutListing().worktrees, []]) {
    const requests = checkoutApi([{ ...checkoutListing(), worktrees }]);
    await openPull();
    expect(button("Checkout")).toBeUndefined();
    expect(page.one("a").getAttribute("href")).toBe("https://github.com/owner/repo/pull/1");
    expect(requests).toEqual([{ path: "/api/fork/github/pulls", body: undefined }]);
    await closeAll(); refreshGithubListing();
  }
});

test("creates from the main workspace when only a linked checkout is selected", async () => {
  for (const sourceId of [null, "main"]) {
    const listing = checkoutListing(sourceId);
    listing.source.source_checkout_path = "/linked"; listing.worktrees = [];
    const opened = { workspace_id: "new", pane_id: "p2", path: "/new", branch: "topic", already_open: false };
    const requests = checkoutApi([listing], {
      "/api/worktree/open": { workspace_id: "main", pane_id: "p0", path: "/repo", branch: "main", already_open: false },
      "/api/worktree/pull-request-fetch": { ref: "origin/topic" },
      "/api/worktree/create": opened,
    });
    let result: unknown;
    await openPull((next) => { result = next; });
    await click("Checkout");
    expect(requests.filter((request) => request.body)).toEqual([
      ...(sourceId ? [] : [{ path: "/api/worktree/open", body: { workspace_id: "w1", path: "/repo" } }]),
      { path: "/api/worktree/pull-request-fetch", body: { workspace_id: "main", branch: "topic" } },
      { path: "/api/worktree/create", body: { workspace_id: "main", branch: "topic", base: "origin/topic" } },
    ]);
    expect(result).toEqual(opened);
    await closeAll(); refreshGithubListing();
  }
});

test("the sidebar footer offers Pull requests and Notes only when their fork switches are enabled", async () => {
  window.localStorage.setItem("ovis:settings", JSON.stringify({ showPullRequests: true }));
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: false, notes: false }));
  await page.render(<SettingsProvider><ForkPlaceButtons /></SettingsProvider>);
  expect([...page.container.querySelectorAll("button")].map((node) => node.getAttribute("aria-label"))).toEqual([]);
  await unmount();

  window.localStorage.setItem("ovis:settings", JSON.stringify({ showPullRequests: false }));
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: true, notes: true }));
  await page.render(<SettingsProvider><ForkPlaceButtons /></SettingsProvider>);
  const labels = [...page.container.querySelectorAll("button")].map((node) => node.getAttribute("aria-label"));
  expect(labels).toEqual(["Pull requests", "Notes"]);
});

test("the fork Pull requests switch controls the inbox independently of upstream's Show pull requests", async () => {
  window.localStorage.setItem("ovis:settings", JSON.stringify({ showPullRequests: true }));
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: true, notes: true }));
  await page.render(<SettingsProvider>
    <GitHubPage />
    <ForkPage />
    <ForkPlaceButtons />
    <ForkPlaceSection wide drawerOpen watching={false} onOpened={() => {}}>Workspace list</ForkPlaceSection>
    <ForkPlacePane wide watching={false} onOpenList={() => {}} onOpened={() => {}} />
  </SettingsProvider>);
  const placeButton = () => page.container.querySelector<HTMLButtonElement>(".fork-place-button[aria-label='Pull requests']");
  const forkSwitch = () => page.container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Pull requests"]')!;
  await act(async () => { placeButton()!.click(); });
  await click("Fix this");
  expect(page.container.querySelector(".fork-github-pull")).not.toBeNull();
  // Turning off upstream's shared Show pull requests switch must leave the fork inbox open.
  await click("Show pull requests");
  expect(placeButton()).not.toBeNull();
  expect(page.container.querySelector(".fork-github-pull")).not.toBeNull();
  // Turning off the fork's Pull requests switch closes the fork inbox while keeping Notes available.
  await act(async () => { forkSwitch().click(); });
  expect(placeButton()).toBeNull();
  expect(page.container.querySelector(".fork-place-button[aria-label='Notes']")).not.toBeNull();
  expect(page.container.querySelector(".fork-github-pane")).toBeNull();
  expect(page.container.textContent).toContain("Workspace list");
  await act(async () => { forkSwitch().click(); });
  expect(placeButton()).not.toBeNull();
  expect(page.container.querySelector(".fork-github-pane")).toBeNull();
});

test("Markdown PR links follow the fork pullRequests switch, not upstream's showPullRequests", async () => {
  const opened: string[] = [];
  setPullLinkOpener((repository, number) => opened.push(`${repository}#${number}`));

  window.localStorage.setItem("ovis:settings", JSON.stringify({ showPullRequests: true }));
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: false }));
  await page.render(<SettingsProvider><Markdown>{"https://github.com/owner/repo/pull/1"}</Markdown></SettingsProvider>);
  await act(async () => { page.one("a").click(); });
  expect(opened).toEqual([]);
  await unmount();

  window.localStorage.setItem("ovis:settings", JSON.stringify({ showPullRequests: false }));
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: true }));
  await page.render(<SettingsProvider><Markdown>{"https://github.com/owner/repo/pull/1"}</Markdown></SettingsProvider>);
  await act(async () => { page.one("a").click(); });
  expect(opened).toEqual(["owner/repo#1"]);
});

test("loads once, opens the page beside the list, and refreshes without redirecting", async () => {
  await wideGithub();
  expect(calls).toBe(1);
  expect(page.container.querySelectorAll("a")).toHaveLength(0);
  expect(page.container.textContent).toContain("Choose a pull request to open it here.");
  await click("Fix this");
  expect(page.one("a").getAttribute("href")).toBe("https://github.com/owner/repo/pull/1");
  expect(button("Checkout")).toBeDefined();
  // one repository: no filter to offer (githubGroups' own tests cover choosing one)
  expect(button("Repositories")).toBeUndefined();
  await click("Refresh"); expect(calls).toBe(2);
});

test("offers a clone for unknown repos, nothing to observers, and shows empty and CLI errors", async () => {
  for (const watching of [false, true]) {
    const review = (payload as { review: { workspace_id?: string }[] }).review[0]!;
    if (watching) review.workspace_id = "w1"; else delete review.workspace_id;
    await openPull(() => {}, watching);
    expect(button("Checkout")).toBeUndefined();
    expect(button("Clone and checkout") !== undefined).toBe(!watching);
    await closeAll(); refreshGithubListing();
  }
  setPlace("workspaces");
  payload = { accounts: ["me"], review: [], yours: [] };
  await page.render(<SettingsProvider><GithubInbox wide watching={false} onOpened={() => {}} /></SettingsProvider>);
  expect(page.container.textContent).toContain("Nothing needs you");
  for (const code of ["gh_missing", "gh_signed_out", "rate_limited", "gh_failed"]) {
    responseCode = 409; payload = { error: { code, message: "Failure" } };
    await click("Refresh");
    expect(page.container.querySelector('[role="alert"]')).not.toBeNull();
  }
});

/** A phone's chat, whose links open here: each GET it makes, answered when the test says so. */
async function phoneChat() {
  const asked: { url: string; answer(body: unknown, status?: number): Promise<void> }[] = [];
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: (url: string) => new Promise<Response>((resolve) => {
    asked.push({ url, answer: (body, status = 200) => act(async () => resolve(Response.json(body, { status }))) });
  }) });
  await page.render(<SettingsProvider><ForkGithubPane wide={false} watching={false} onOpenList={() => {}} onOpened={() => {}} /></SettingsProvider>);
  const follow = async (href: string) => {
    await act(async () => { openPullLink({ button: 0, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, preventDefault() {} }, href, true); });
    await actUntil(() => page.container.querySelector(".fork-github-pull") !== null);
  };
  const of = (start: string) => asked.filter(({ url }) => url.startsWith(start));
  return { follow, of, details: () => of(DETAIL), files: () => of("/api/fork/github/pull/files?") };
}
const checkoutButton = () => button("Checkout") ?? button("Clone and checkout");

test("a chat link opens its page before the list or the pull request is read, and offers Checkout once both say how", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/501/files#diff-1");
  expect(page.one(".fork-github-pull-where").textContent).toBe("owner/repo · #501");
  expect(page.one("a").getAttribute("href")).toBe("https://github.com/owner/repo/pull/501");
  expect(chat.details().map(({ url }) => url)).toEqual(["/api/fork/github/pull?repo=owner%2Frepo&number=501"]);
  expect(checkoutButton()).toBeUndefined();
  const opened = page.one(".fork-github-pull");
  await chat.details()[0]!.answer(detailOf(501, { title: "From GitHub" }));
  expect(page.one("h1").textContent).toBe("From GitHub");
  expect(checkoutButton()).toBeUndefined();
  await chat.of("/api/fork/github/pulls")[0]!.answer(payload);
  // the list knows the repository's workspace: Checkout, not another clone, on the same page
  expect(button("Checkout")).toBeDefined();
  expect(page.one(".fork-github-pull")).toBe(opened);
  expect(chat.details()).toHaveLength(1);
});

test("a chat link's fork PR never offers Checkout, and an unread list still leaves a clone", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/502#issuecomment-7");
  await chat.of("/api/fork/github/pulls")[0]!.answer({ error: { code: "gh_failed", message: "Unread" } }, 409);
  expect(checkoutButton()).toBeUndefined();
  await chat.details()[0]!.answer(detailOf(502, { fork: true }));
  expect(checkoutButton()).toBeUndefined();
  await chat.follow("https://github.com/owner/repo/pull/503");
  await chat.of("/api/fork/github/pulls")[1]!.answer({ error: { code: "gh_failed", message: "Unread" } }, 409);
  await chat.details()[1]!.answer(detailOf(503));
  expect(button("Clone and checkout")).toBeDefined();
});

test("a slow earlier link never takes the place of a later one, nor reopens a closed page", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/504");
  await chat.follow("https://github.com/owner/repo/pull/505");
  await chat.details()[1]!.answer(detailOf(505, { title: "Later" }));
  await chat.details()[0]!.answer(detailOf(504, { title: "Earlier" }));
  expect(page.one("h1").textContent).toBe("Later");
  await act(async () => closeGithubPull());
  await chat.of("/api/fork/github/pulls")[0]!.answer(payload);
  expect(page.container.querySelector(".fork-github-pull")).toBeNull();
});

test("a linked PR the list has opens as its row, with the row's account", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/506");
  await chat.of("/api/fork/github/pulls")[0]!.answer({ accounts: ["me", "work"], review: [], yours: [{ ...detailOf(507), branch: "topic", account: "work", workspace_id: "w1" }], team: [] });
  await chat.follow("https://github.com/Owner/Repo/pull/507/commits");
  expect(page.one("h1").textContent).toBe("Fix this");
  expect(button("Checkout")).toBeDefined();
  expect(chat.details()[1]!.url).toBe("/api/fork/github/pull?repo=owner%2Frepo&number=507&account=work");
  expect(chat.of("/api/fork/github/pulls")).toHaveLength(1);
});

test("a page just read has its patches read ahead with the account that read it, quietly", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/508");
  expect(chat.files()).toHaveLength(0);
  await chat.details()[0]!.answer(detailOf(508, { viewer: "work" }));
  expect(chat.files().map(({ url }) => url)).toEqual([`/api/fork/github/pull/files?repo=owner%2Frepo&number=508&account=work&head=${"a".repeat(40)}&base=main`]);
  await chat.files()[0]!.answer({ error: { code: "gh_failed", message: "Unread" } }, 409);
  expect(page.container.querySelector('[role="alert"]')).toBeNull();
  // the failed read is forgotten: opening the files reads them again
  await click("Files 1");
  await click("Expand all");
  expect(chat.files()).toHaveLength(2);
  await chat.files()[1]!.answer({ files: [{ path: "a.txt", previous: null, patch: null }] });
  // read a moment ago: neither the page nor its patches are read again
  await act(async () => closeGithubPull());
  await chat.follow("https://github.com/owner/repo/pull/508");
  expect([chat.details().length, chat.files().length]).toEqual([1, 2]);
  // nothing changed, nothing to read ahead
  await chat.follow("https://github.com/owner/repo/pull/509");
  await chat.details()[1]!.answer(detailOf(509, { changed_files: 0, files: [] }));
  expect(chat.files()).toHaveLength(2);
});

test("an old copy of a page shows while it is read again, and reads no patches ahead", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/510");
  await chat.details()[0]!.answer({ error: { code: "gh_failed", message: "Unread" } }, 409);
  expect(page.container.querySelector('[role="alert"]')).not.toBeNull();
  await act(async () => closeGithubPull());
  await chat.follow("https://github.com/owner/repo/pull/510");
  await chat.details()[1]!.answer(detailOf(510));
  expect(chat.files()).toHaveLength(1);
  await act(async () => closeGithubPull());
  setSystemTime(Date.now() + 6000);
  await chat.follow("https://github.com/owner/repo/pull/510");
  expect(page.one("h1").textContent).toBe("Fix this");
  expect([chat.details().length, chat.files().length]).toEqual([3, 1]);
});

test("an action reads the page again as the account it was read with, clearing the last error", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/511");
  await chat.of("/api/fork/github/pulls")[0]!.answer(payload);
  await chat.details()[0]!.answer(detailOf(511, { state: "closed", viewer: "work", author: "work", changed_files: 0 }));
  await click("Checkout");
  await chat.of("/api/worktree/list")[0]!.answer({ error: { code: "not_git_repository", message: "Gone" } }, 404);
  expect(page.container.querySelector('[role="alert"]')).not.toBeNull();
  await click("Reopen");
  await chat.of("/api/fork/github/pull/action")[0]!.answer({ ok: true });
  expect(page.container.querySelector('[role="alert"]')).toBeNull();
  expect(chat.details()[1]!.url).toBe("/api/fork/github/pull?repo=owner%2Frepo&number=511&account=work");
});

test("a page read as one account is read again for a row another account listed, before it offers anything", async () => {
  for (const [number, closes] of [[512, true], [513, false]] as const) {
    // no list, in memory or kept on the device, says which account the repository is read by
    refreshGithubListing();
    window.localStorage.removeItem("ovis:fork-list:github");
    const chat = await phoneChat();
    await chat.follow(`https://github.com/owner/repo/pull/${number}`);
    await chat.details()[0]!.answer(detailOf(number, { viewer: "me", author: "me" }));
    expect(button("Close")).toBeDefined();
    if (closes) await act(async () => closeGithubPull());
    await chat.of("/api/fork/github/pulls")[0]!.answer({ accounts: ["me", "work"], review: [], yours: [{ ...detailOf(number), branch: "topic", account: "work" }], team: [] });
    await chat.follow(`https://github.com/owner/repo/pull/${number}`);
    expect(chat.details()[1]?.url).toBe(`/api/fork/github/pull?repo=owner%2Frepo&number=${number}&account=work`);
    expect(button("Close")).toBeUndefined();
    await chat.details()[1]!.answer(detailOf(number, { viewer: "work", can_write: true, merge_methods: ["squash"] }));
    expect(button("Squash and merge")).toBeDefined();
    await closeAll();
  }
});

test("a link followed again later is read as whichever account can, and says when none is signed in", async () => {
  const chat = await phoneChat();
  const again = async () => {
    await act(async () => closeGithubPull());
    setSystemTime(Date.now() + 6000);
    await chat.follow("https://github.com/owner/repo/pull/514");
  };
  await chat.follow("https://github.com/owner/repo/pull/514");
  await chat.details()[0]!.answer(detailOf(514, { viewer: "me" }));
  await again();
  expect(chat.details()[1]!.url).toBe("/api/fork/github/pull?repo=owner%2Frepo&number=514");
  await chat.details()[1]!.answer(detailOf(514, { viewer: "work", head_sha: "b".repeat(40) }));
  expect(chat.files()[1]!.url).toContain("account=work");
  await again();
  await chat.details()[2]!.answer({ error: { code: "gh_signed_out", message: "Sign in" } }, 409);
  expect(page.one('[role="alert"]').textContent).toContain("gh auth login");
});

test("a press waiting to be confirmed is dropped when the page turns out to be another account's", async () => {
  const chat = await phoneChat();
  const can = { can_write: true, merge_methods: ["squash"], author: "someone" };
  await chat.follow("https://github.com/owner/repo/pull/515");
  await chat.details()[0]!.answer(detailOf(515, { ...can, viewer: "me" }));
  await act(async () => closeGithubPull());
  setSystemTime(Date.now() + 6000);
  await chat.follow("https://github.com/owner/repo/pull/515");
  const opened = page.one(".fork-github-pull");
  await click("Squash and merge");
  await click("Close");
  expect(button("Confirm: Squash and merge")).toBeDefined();
  expect(button("Confirm: close")).toBeDefined();
  await chat.details()[1]!.answer(detailOf(515, { ...can, viewer: "work" }));
  expect(button("Confirm: Squash and merge")).toBeUndefined();
  expect(button("Confirm: close")).toBeUndefined();
  expect(page.one(".fork-github-pull")).toBe(opened);
  await click("Squash and merge");
  await click("Close");
  expect(chat.of("/api/fork/github/pull/action")).toHaveLength(0);
});

/** Its own number per test: pages read stay in memory from one to the next. */
const keptRow = (number: number) => ({ repository: "owner/repo", number, title: "Fix this", url: `https://github.com/owner/repo/pull/${number}`, branch: "topic", author: "me", draft: false, fork: false, updated_at: "2026-01-01", checks: "failing", review: "none", checkout: null, workspace_id: "old" });
const LIST_KEY = "ovis:fork-list:github";

test("a list kept from an earlier visit draws at once, and Checkout waits for the workspace the new read gives", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ accounts: ["me"], review: [keptRow(601)], yours: [], team: [] }));
  let answer: (reply: Response) => void = () => {};
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: (url: string) => url.startsWith(DETAIL) ? Promise.resolve(Response.json(detailOf(601)))
    : url === "/api/fork/github/pulls" ? new Promise<Response>((resolve) => { answer = resolve; }) : Promise.resolve(Response.json({ files: [] })) });
  await openPull();
  await actUntil(() => page.container.querySelector(".fork-github-facts") !== null);
  // a workspace id from another visit may name another repository's workspace now
  expect(button("Checkout")).toBeUndefined();
  expect(button("Clone and checkout")).toBeUndefined();
  await act(async () => answer(Response.json({ accounts: ["me"], review: [{ ...keptRow(601), workspace_id: "w1" }], yours: [], team: [] })));
  await actUntil(() => button("Checkout") !== undefined);
  await closeAll();
});

test("a kept list that is damaged reads as none, and a sign-out forgets it", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ review: [{ number: 1 }], yours: [] }));
  responseCode = 409; payload = { error: { code: "gh_signed_out", message: "Sign in" } };
  await wideGithub();
  expect(page.one(".inbox-scroll").textContent).toContain("Sign in on this PC");
  await closeAll();
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ accounts: ["me"], review: [keptRow(602)], yours: [], team: [] }));
  await wideGithub();
  expect(button("Fix this")).toBeUndefined();
  expect(window.localStorage.getItem(LIST_KEY)).toBe("null");
  // coming back shows none of it either, and asks again
  await unmount();
  const before = calls;
  await wideGithub();
  expect(button("Fix this")).toBeUndefined();
  expect(calls).toBe(before + 1);
  await closeAll();
});

test("signing out closes the section, and asks for nothing the PC could still answer", async () => {
  const answers: ((reply: Response) => void)[] = [];
  const list = () => Response.json({ accounts: ["me"], review: [keptRow(607)], yours: [], team: [] });
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => url.startsWith(DETAIL) ? Response.json(detailOf(607)) : url === "/api/fork/github/pulls" ? new Promise<Response>((resolve) => { answers.push(resolve); }) : Response.json({ files: [] }) });
  setPlace("github");
  await page.render(<SettingsProvider>
    <ForkPlaceSection wide drawerOpen={false} watching={false} onOpened={() => {}}><div className="workspaces" /></ForkPlaceSection>
    <ForkPlacePane wide watching={false} onOpenList={() => {}} onOpened={() => {}} />
  </SettingsProvider>);
  await act(async () => answers[0]!(list()));
  await click("Fix this");
  await click("Refresh");
  await act(async () => forgetPlaceLists());
  await act(async () => answers[1]!(list()));
  expect(page.container.querySelector(".workspaces")).not.toBeNull();
  expect(page.container.textContent).not.toContain("Fix this");
  expect(window.localStorage.getItem(LIST_KEY)).toBeNull();
  expect(answers).toHaveLength(2);
  await closeAll();
});

test("a page on its way when the list is refused is not shown", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ accounts: ["me"], review: [keptRow(610)], yours: [], team: [] }));
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/610");
  await chat.of("/api/fork/github/pulls")[0]!.answer({}, 403);
  await chat.details()[0]!.answer(detailOf(610, { body: "a private line" }));
  expect(page.container.textContent).not.toContain("a private line");
  expect(button("Try again")).toBeDefined();
  await closeAll();
});

test("a page read before goes, with its actions, once reading it again is refused", async () => {
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/611");
  await chat.details()[0]!.answer(detailOf(611, { body: "a private line", can_write: true, merge_methods: ["squash"] }));
  await act(async () => closeGithubPull());
  setSystemTime(Date.now() + 60_000);
  await chat.follow("https://github.com/owner/repo/pull/611");
  expect(button("Squash and merge")).toBeDefined();
  await chat.details()[1]!.answer({}, 403);
  expect(page.container.textContent).not.toContain("a private line");
  expect(button("Squash and merge")).toBeUndefined();
  expect(button("Try again")).toBeDefined();
  await closeAll();
});

test("a page this device may no longer read takes the rows off the screen, even when the list cannot be read", async () => {
  let refused = false;
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (url.startsWith(DETAIL)) { refused = true; return Response.json({}, { status: 403 }); }
    return refused ? Response.json({ error: { code: "gh_failed", message: "No" } }, { status: 503 }) : Response.json({ accounts: ["me"], review: [keptRow(608)], yours: [], team: [] });
  } });
  await openPull();
  await actUntil(() => page.one(".fork-github").textContent.includes("Could not read"));
  expect(page.one(".fork-github").textContent).not.toContain("Fix this");
  await closeAll();
});

test("a kept row offers no clone while the list cannot be read, and Checkout once it can", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ accounts: ["me"], review: [keptRow(606)], yours: [], team: [] }));
  let fails = true;
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (url.startsWith(DETAIL)) return Response.json(detailOf(606));
    if (url !== "/api/fork/github/pulls") return Response.json({ files: [] });
    return fails ? Response.json({ error: { code: "gh_failed", message: "No" } }, { status: 503 }) : Response.json({ accounts: ["me"], review: [{ ...keptRow(606), workspace_id: "w1" }], yours: [], team: [] });
  } });
  await openPull();
  await actUntil(() => page.container.querySelector(".fork-github-facts") !== null);
  expect(button("Clone and checkout")).toBeUndefined();
  fails = false;
  await click("Refresh");
  await actUntil(() => button("Checkout") !== undefined);
  await closeAll();
});

test("a first read shows placeholder rows, and Try again reads after it fails", async () => {
  let answer: (reply: Response) => void = () => {};
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: () => new Promise<Response>((resolve) => { answer = resolve; }) });
  await wideGithub();
  expect(page.one(".inbox-scroll [role=status]").textContent).toContain("Reading pull requests…");
  expect(page.container.querySelectorAll(".inbox-scroll .skeleton").length).toBeGreaterThan(0);
  await act(async () => answer(Response.json({ error: { code: "gh_failed", message: "No" } }, { status: 409 })));
  await actUntil(() => button("Try again") !== undefined);
  await click("Try again");
  await act(async () => answer(Response.json(payload)));
  await actUntil(() => button("Fix this") !== undefined);
  await closeAll();
});

test("a page says what its row knows while it is read, and Try again reads it after it fails", async () => {
  let answer: (reply: Response) => void = () => {};
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => url.startsWith(DETAIL) ? new Promise<Response>((resolve) => { answer = resolve; }) : Response.json({ ...payload as object, review: [keptRow(604)] }) });
  await openPull();
  await actUntil(() => page.container.querySelector(".fork-github-pull-meta") !== null);
  const words = page.one(".fork-github-pull").textContent;
  for (const known of ["Open", "me", "topic", "Checks failing"]) expect(words).toContain(known);
  await act(async () => answer(detailUnread()));
  await actUntil(() => button("Try again") !== undefined);
  await click("Try again");
  await act(async () => answer(Response.json(detailOf(604))));
  await actUntil(() => page.container.querySelector(".fork-github-facts") !== null);
  await closeAll();
});

test("resting on a row reads its page once, before and through the press that opens it", async () => {
  let details = 0;
  let answer: (reply: Response) => void = () => {};
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: async (url: string) => {
    if (!url.startsWith(DETAIL)) return Response.json({ accounts: ["me"], review: [keptRow(605)], yours: [], team: [] });
    details++;
    return new Promise<Response>((resolve) => { answer = resolve; });
  } });
  await wideGithub();
  const over = (type: string) => act(async () => { button("Fix this").dispatchEvent(new page.window.MouseEvent(type, { bubbles: true }) as unknown as Event); });
  jest.useFakeTimers();
  try {
    await over("pointerover");
    await over("pointerout");
    await act(async () => { jest.advanceTimersByTime(150); });
    expect(details).toBe(0);
    await over("pointerover");
    await act(async () => forgetPlaceLists());
    await act(async () => { jest.advanceTimersByTime(150); });
    expect(details).toBe(0);
  } finally {
    jest.useRealTimers();
  }
  await act(async () => setPlace("github"));
  await over("pointerout");
  await over("pointerover");
  await actUntil(() => details === 1);
  await click("Fix this");
  await act(async () => answer(Response.json(detailOf(605))));
  await actUntil(() => page.container.querySelector(".fork-github-facts") !== null);
  expect(details).toBe(1);
  await closeAll();
});

test("a link to a kept row leaves a clone when the list cannot be read", async () => {
  window.localStorage.setItem(LIST_KEY, JSON.stringify({ accounts: ["me"], review: [keptRow(609)], yours: [], team: [] }));
  const chat = await phoneChat();
  await chat.follow("https://github.com/owner/repo/pull/609");
  await chat.details()[0]!.answer(detailOf(609));
  expect(button("Clone and checkout")).toBeUndefined();
  await chat.of("/api/fork/github/pulls")[0]!.answer({ error: { code: "gh_failed", message: "No" } }, 503);
  await actUntil(() => button("Clone and checkout") !== undefined);
  await closeAll();
});
