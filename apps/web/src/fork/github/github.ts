import { useLayoutEffect, useRef } from "react";

import type { GithubPull, GithubPullDetail, GithubPulls } from "../../../../../packages/protocol/github.ts";
import { getJson } from "../../lib/api.ts";
import { keptPlaceList } from "../navigation/placeList.ts";

/** A page as read, when, and the account it was read as, whose permissions it shows. */
export interface GithubPageRead { detail: GithubPullDetail; at: number; account: string | undefined }
/** Pages read this visit: one read a moment ago is not read again. */
export const githubPageCache = new Map<string, GithubPageRead>();
/** What was read, unless the row asks for another account's page. */
export const readFor = (row: GithubPull, read: GithubPageRead | null | undefined): GithubPageRead | null =>
  read && (row.account === undefined || row.account === read.account) ? read : null;

const pageReads = new Map<string, { account: string | undefined; page: Promise<GithubPageRead> }>();
let forgotten = 0;
/** No page read before now is shown any more, nor one on its way. */
export function forgetGithubPages(): void { forgotten++; githubPageCache.clear(); pageReads.clear(); }
/** Reads a page as `account`, or as any that can. One being read is joined, unless an action asks for it `anew`. */
export function readGithubPage(row: GithubPull, account: string | undefined, anew = false): Promise<GithubPageRead> {
  const running = pageReads.get(row.url);
  if (!anew && running && running.account === account) return running.page;
  const query = new URLSearchParams({ repo: row.repository, number: String(row.number), ...account ? { account } : {} });
  // a read that a later one replaced keeps nothing: it may be from before an action
  const asked = forgotten;
  const latest = (): boolean => pageReads.get(row.url)?.page === page;
  const page: Promise<GithubPageRead> = getJson<GithubPullDetail>(`/api/fork/github/pull?${query}`, { cache: "no-store" }).then((detail) => {
    if (asked !== forgotten) throw new Error("the page was forgotten while it was read");
    const read = { detail, at: Date.now(), account: account ?? detail.viewer ?? undefined };
    if (latest()) githubPageCache.set(row.url, read);
    return read;
  }).finally(() => { if (latest()) pageReads.delete(row.url); });
  pageReads.set(row.url, { account, page });
  return page;
}

/** The open pull request; `placing` while the list that says which workspace has its repository is still being read. */
export type OpenGithubPull = GithubPull & { placing?: boolean };

const isRow = (value: unknown): value is GithubPull => {
  const row = value as Partial<GithubPull> | null;
  return typeof row === "object" && row !== null && typeof row.number === "number" && [row.url, row.title, row.repository, row.branch, row.updated_at].every((field) => typeof field === "string");
};
/** The list of an earlier visit. Its workspaces may be others' by now, so its rows are `placing` until it is read again. */
export const keptGithubList = keptPlaceList<GithubPulls>("github", (value) => {
  const list = value as Partial<GithubPulls> | null;
  const groups = [list?.review, list?.yours, list?.team ?? []].map((rows) => Array.isArray(rows) && rows.every(isRow)
    ? rows.map((row): OpenGithubPull => ({ ...row, workspace_id: undefined, placing: true })) : null);
  const [review, yours, team] = groups;
  return review && yours && team ? { accounts: [], review, yours, team } : null;
});

/** "3 hours ago", in the browser's language. */
export function ago(iso: string): string {
  const seconds = (Date.parse(iso) - Date.now()) / 1000;
  const format = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, size] of [["year", 31_536_000], ["month", 2_592_000], ["week", 604_800], ["day", 86_400], ["hour", 3_600], ["minute", 60]] as const) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return format.format(0, "minute");
}

/** Chips count unique URLs, not memberships: a PR may be in more than one group. */
export function githubGroups(listing: GithubPulls, selected: string) {
  const team = listing.team ?? [];
  const unique = new Map([...listing.review, ...listing.yours, ...team].map((pr) => [pr.url, pr]));
  const counts = new Map<string, number>();
  for (const pr of unique.values()) counts.set(pr.repository, (counts.get(pr.repository) ?? 0) + 1);
  if (!counts.has(selected)) selected = "";
  const filter = (rows: GithubPull[]) => rows.filter((pr) => !selected || pr.repository === selected).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return { selected, repos: [...counts].sort(([a], [b]) => a.localeCompare(b)), review: filter(listing.review), yours: filter(listing.yours), team: filter(team) };
}

/** A section's rows with each stack as one: its top pull request, where the stack's latest one is, and the rest of it
    under that, top down. A pull request on its own has nothing under it. */
export function githubStacks(rows: readonly GithubPull[]): { pr: GithubPull; below: GithubPull[] }[] {
  const stacks = new Map<string, GithubPull[]>();
  for (const pr of rows) if (pr.stack) stacks.set(pr.stack.id, [...stacks.get(pr.stack.id) ?? [], pr]);
  const shown = new Set<string>();
  return rows.flatMap((pr) => {
    if (!pr.stack) return [{ pr, below: [] }];
    if (shown.has(pr.stack.id)) return [];
    shown.add(pr.stack.id);
    const [top, ...below] = [...stacks.get(pr.stack.id)!].sort((a, b) => b.stack!.position - a.stack!.position);
    return [{ pr: top!, below }];
  });
}

const REPO_KEY = "ovis:fork-github-repo";
export function loadGithubRepo(): string {
  try { return window.localStorage.getItem(REPO_KEY) ?? ""; } catch { return ""; }
}
export function saveGithubRepo(repo: string): void {
  try { window.localStorage.setItem(REPO_KEY, repo); } catch { /* storage may be disabled */ }
}

/** The rows whose title, repository, #number, author or branch hold every word typed, in any case. */
export function githubSearched(rows: readonly GithubPull[], query: string): GithubPull[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...rows];
  return rows.filter((pr) => {
    const text = `${pr.title} ${pr.repository} #${pr.number} ${pr.author ?? ""} ${pr.branch}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** Where each list and page was scrolled to, kept for this visit to the app. */
const scrolls = new Map<string, number>();

/**
 * Keeps a scrolling element where it was left, per key: once `ready`, it goes back there, again each
 * frame as its content grows into place (lazy diffs), until it gets there, two seconds pass or the user
 * scrolls. Its position is kept as it scrolls.
 */
export function useKeptScroll<T extends HTMLElement>(key: string, ready: boolean) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const host = ref.current;
    if (host === null || !ready) return;
    const target = scrolls.get(key) ?? 0;
    let holding = target > 0;
    let frame = 0;
    const started = performance.now();
    const hold = (): void => {
      if (!holding) return;
      host.scrollTop = target;
      if (Math.abs(host.scrollTop - target) < 1 || performance.now() - started > 2000) holding = false;
      else frame = requestAnimationFrame(hold);
    };
    if (target === 0) host.scrollTop = 0;
    else hold();
    const release = (): void => { holding = false; };
    const keep = (): void => { if (!holding) scrolls.set(key, host.scrollTop); };
    const kinds = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    host.addEventListener("scroll", keep, { passive: true });
    for (const kind of kinds) host.addEventListener(kind, release, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("scroll", keep);
      for (const kind of kinds) host.removeEventListener(kind, release);
    };
  }, [key, ready]);
  return ref;
}
