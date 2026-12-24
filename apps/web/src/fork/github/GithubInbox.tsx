import { type ComponentProps, type ReactNode, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronRight, ChevronUp, CircleDot, CircleX, FolderGit2, ListFilter, RefreshCw, Search, X } from "lucide-react";

import { LazySurface } from "../../components/LazySurface.tsx";
import { RowMenu } from "../../components/RowMenu.tsx";

import type { GithubPull, GithubPulls } from "../../../../../packages/protocol/github.ts";
import type { WorktreeOpened } from "../../../../../packages/protocol/protocol.ts";
import { ApiError } from "@ovis/sdk/host";
import { getJson } from "../../lib/api.ts";
import { useT } from "../../lib/i18n.ts";
import { usePhoneSheetBack } from "../../lib/sheetHistory.ts";
import { useSettings } from "../../lib/settings.ts";
import { ago, forgetGithubPages, githubGroups, githubPageCache, githubSearched, githubStacks, keptGithubList, loadGithubRepo, readFor, readGithubPage, saveGithubRepo, useKeptScroll, type OpenGithubPull } from "./github.ts";
import { setPullLinkOpener } from "./pullLinks.ts";
import { pullRequestWords } from "./pullRequestWords.ts";
import { closePlace, onPlaceLeft, setPlace, usePlace } from "../navigation/place.ts";
import { PlaceReadFailed, PlaceRowsLoading } from "../navigation/PlaceLoading.tsx";
import { onPlaceListsForgotten, signedOutOf } from "../navigation/placeList.ts";
import "./GithubInbox.css";

const loadPullPage = () => import("./GithubPull.tsx");
const PullPage = lazy(() => loadPullPage().then(({ GithubPullPage }) => ({ default: GithubPullPage })));

function GithubPullPage(props: ComponentProps<typeof PullPage>) {
  return <LazySurface mode="page" onClose={props.actions.close}><PullPage {...props} /></LazySurface>;
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/* The open pull request, beside the list or over it on a phone. */
let pull: OpenGithubPull | null = null;
let linked = false;
const emit = () => { for (const listener of listeners) listener(); };
/** `clones`: a list that cannot be read leaves it Clone, as a link always had; a kept row, which may have a workspace,
    waits for one that can. */
function openPull(next: OpenGithubPull, fromLink = false, clones = false): void {
  pull = next; linked = fromLink; emit();
  if (next.placing) readListing().catch(() => { if (pull === next && clones) place(next); });
}
const place = (placing: OpenGithubPull, workspace_id?: string): void => openPull({ ...placing, workspace_id, placing: false }, linked);
export function closeGithubPull(): void { pull = null; linked = false; emit(); }
onPlaceLeft((from) => { if (from === "github" && !linked) closeGithubPull(); });
const useOpenPull = () => useSyncExternalStore(subscribe, () => pull, () => null);
const useLinked = () => useSyncExternalStore(subscribe, () => linked, () => false);
export const useHasOpenGithubPull = (): boolean => useSyncExternalStore(subscribe, () => pull !== null && !linked, () => false);

/** The row a link stands for: the list's own when it has one, else a placeholder its page fills in, with the account
    and workspace the list knows its repository by. A list not read yet is read behind it, for that workspace alone. */
function openLinkedPull(repository: string, number: number, fromLink: boolean): void {
  loadPullPage().catch(() => { /* LazySurface shows why it did not load */ });
  const last = lastListing();
  const rows = last === null ? [] : rowsOf(last.value, repository);
  const listed = rows.find((row) => row.number === number);
  if (listed) { openPull(listed, fromLink, true); return; }
  openPull({ repository, number, url: `https://github.com/${repository}/pull/${number}`, title: `${repository} #${number}`, branch: "", author: null, draft: false, fork: false,
    updated_at: "", checks: "none", review: "none", checkout: null, account: rows[0]?.account, workspace_id: workspaceOf(rows), placing: listingCache === null }, fromLink, true);
}
const rowsOf = (listing: GithubPulls, repository: string): GithubPull[] =>
  [...listing.review, ...listing.yours, ...listing.team ?? []].filter((row) => row.repository.toLowerCase() === repository.toLowerCase());
const workspaceOf = (rows: GithubPull[]): string | undefined => rows.find((row) => row.workspace_id)?.workspace_id;

/** Another pull request opened from a page (one of its stack's), in its place: Back still returns to the list. */
function openGithubSibling(repository: string, number: number): void { openLinkedPull(repository, number, linked); }

/** A chat's link opens its pull request beside the wide list, or over the chat on a phone. */
function openLinked(onOpenList: () => void) {
  return (repository: string, number: number): void => {
    const phone = window.matchMedia?.("(min-width: 769px)").matches !== true;
    if (!phone) { onOpenList(); setPlace("github"); }
    openLinkedPull(repository, number, phone);
  };
}

const pullPageActions = { close: closeGithubPull, openSibling: openGithubSibling, refreshListing: refreshGithubListing };

export interface ViewProps { wide: boolean; watching: boolean; onOpened(this: void, opened: WorktreeOpened): void }

/** One line in App's pane area: the open pull request fullscreen on narrow screens, or beside the wide list. */
export function ForkGithubPane({ wide, watching, onOpened, onOpenList }: ViewProps & { onOpenList?(this: void): void }) {
  const { settings } = useSettings();
  const current = usePlace();
  const open = useOpenPull();
  const fromLink = useLinked();
  const t = useT();
  // KEEP ON UPSTREAM SYNC: reads fork `pullRequests`, independent of upstream `showPullRequests`.
  const detailOnPhone = settings.pullRequests && !wide && open !== null && (fromLink || current === "github");
  const closeOnPhone = useCallback(() => {
    const returnToList = !fromLink;
    closeGithubPull();
    if (returnToList) onOpenList?.();
  }, [fromLink, onOpenList]);
  usePhoneSheetBack(closeOnPhone, detailOnPhone);
  const phoneActions = useMemo(() => ({ ...pullPageActions, close: closeOnPhone }), [closeOnPhone]);
  useEffect(() => {
    if (settings.pullRequests) return;
    if (current === "github") closePlace();
    if (open !== null) closeGithubPull();
  }, [current, open, settings.pullRequests]);
  useEffect(() => {
    if (!settings.pullRequests || watching || onOpenList === undefined) return;
    setPullLinkOpener(openLinked(onOpenList));
    return () => setPullLinkOpener(null);
  }, [onOpenList, settings.pullRequests, watching]);
  if (detailOnPhone) {
    return <div className="fork-github-pane"><GithubPullPage key={open.url} actions={phoneActions} pull={open} wide={false} watching={watching} onOpened={(opened) => { if (fromLink) closeGithubPull(); else closePlace(); onOpened(opened); }} /></div>;
  }
  if (!settings.pullRequests || !wide || current !== "github") return null;
  return <div className="fork-github-pane">
    {open === null ? <p className="inbox-unchosen" role="status">{t("Choose a pull request to open it here.")}</p>
      : <GithubPullPage key={open.url} actions={pullPageActions} pull={open} wide watching={watching} onOpened={(opened) => { closePlace(); onOpened(opened); }} />}
  </div>;
}

/** The last list read, kept across visits so going back to GitHub draws it at once. */
let listingCache: { value: GithubPulls; at: number } | null = null;
/** That one, or the one an earlier visit left on this device, which is always read again. */
function lastListing(): { value: GithubPulls; at: number } | null {
  const kept = listingCache === null ? keptGithubList.read() : null;
  return kept === null ? listingCache : { value: kept, at: 0 };
}
let listingRead: Promise<GithubPulls> | null = null;
/** Reads the list, once for all who ask while it is being read. */
function readListing(): Promise<GithubPulls> {
  if (listingRead !== null) return listingRead;
  const read = getJson<GithubPulls>("/api/fork/github/pulls", { cache: "no-store" })
    .then((next) => { if (listingRead === read) { listingCache = { value: next, at: Date.now() }; keptGithubList.set(next); }
      if (pull?.placing) place(pull, workspaceOf(rowsOf(next, pull.repository)));
      return next;
    }, (reason: unknown) => { if (signedOutOf(reason) && listingRead === read) { forgetListing(); forgetGithubPages(); } throw reason; })
    .finally(() => { if (listingRead === read) listingRead = null; });
  listingRead = read;
  return read;
}
/** The list, in memory and on the device; one being read is not kept. */
function forgetListing(): void { listingCache = null; listingRead = null; keptGithubList.set(null); }
/** After an action on a pull request: the list is read again, now if it shows, else when it next does. */
let listingVersion = 0;
export function refreshGithubListing(): void { listingCache = null; listingRead = null; listingVersion += 1; emit(); }
onPlaceListsForgotten(() => { clearTimeout(resting); forgetListing(); forgetGithubPages(); closeGithubPull(); });
const useListingVersion = () => useSyncExternalStore(subscribe, () => listingVersion, () => 0);

/** A pointer resting on a row, or a finger pressing it, this long reads its page ahead; one passing over, or a scroll, does not. */
const REST_MS = 100;
let resting: ReturnType<typeof setTimeout> | undefined;
const readsAhead = (row: GithubPull) => ({
  onPointerEnter: () => {
    clearTimeout(resting);
    resting = setTimeout(() => {
      loadPullPage().catch(() => { /* LazySurface shows why it did not load */ });
      if (readFor(row, githubPageCache.get(row.url)) === null) readGithubPage(row, row.account).catch(() => { /* its page reads it again, and says why */ });
    }, REST_MS);
  },
  onPointerLeave: () => clearTimeout(resting),
});

/** The search, kept while the app is open, while navigating between places. */
let searched = "";
/** A set of ids kept on this device, and its toggle: the sections folded, the stacks and drafts shown whole. */
function useKeptSet(key: string): [ReadonlySet<string>, (id: string) => void] {
  const [kept, setKept] = useState<ReadonlySet<string>>(() => { try { return new Set(JSON.parse(window.localStorage.getItem(key) ?? "[]") as string[]); } catch { return new Set(); } });
  const toggle = (id: string): void => setKept((before) => {
    const next = new Set(before);
    if (!next.delete(id)) next.add(id);
    try { window.localStorage.setItem(key, JSON.stringify([...next])); } catch { /* storage may be disabled */ }
    return next;
  });
  return [kept, toggle];
}

/** A row says only what needs you: its CI's mark at its end while it fails or runs (passing is the rule, so it has
    none), changes asked for under its title, and a draft's title dimmed. */
const checkMarks = { failing: [CircleX, "failing"], pending: [CircleDot, "pending"] } as const;

/** `back`: the Workspace list button in the wide header. */
export function GithubInbox({ wide, back, onOpenItem }: ViewProps & { back?: ReactNode; onOpenItem?: ((this: void) => void) | undefined }) {
  const t = useT();
  const open = useOpenPull();
  const [listing, setListing] = useState<GithubPulls | null>(() => lastListing()?.value ?? null);
  const [repo, setRepo] = useState(loadGithubRepo);
  const [refresh, setRefresh] = useState(0);
  const version = useListingVersion();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repoMenu, setRepoMenu] = useState<HTMLElement | null>(null);
  const [query, setQueryState] = useState(searched);
  const setQuery = (next: string): void => { searched = next; setQueryState(next); };
  const [searchAsked, setSearchAsked] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const searchToggle = useRef<HTMLButtonElement>(null);
  // sections are open, stacks folded under their top and drafts under their section's ready ones, until tapped
  const [folded, fold] = useKeptSet("ovis:fork-github-folded");
  const [openStacks, toggleStack] = useKeptSet("ovis:fork-github-stacks-open");
  const [openDrafts, toggleDrafts] = useKeptSet("ovis:fork-github-drafts-open");
  const scroll = useKeptScroll<HTMLDivElement>("pull-requests", listing !== null);
  const errors: Record<string, string> = {
    gh_missing: t("Install gh on this PC"), gh_signed_out: t("Sign in on this PC with gh auth login"),
    rate_limited: t("GitHub is limiting requests; try again later"), gh_failed: t("Could not read GitHub pull requests"),
  };
  useEffect(() => {
    // Coming back shows the last list at once; it is read again only when a minute old, or on Refresh.
    if (refresh === 0 && listingCache !== null && Date.now() - listingCache.at < 60_000) return;
    let cancelled = false;
    setLoading(true); setError(null);
    // forgotten since they were drawn: the rows go too
    if (lastListing() === null) setListing(null);
    readListing().then((next) => {
      if (cancelled) return;
      setListing(next); setLoading(false);
      setRepo((previous) => { const selected = githubGroups(next, previous).selected; saveGithubRepo(selected); return selected; });
    }, (reason: unknown) => {
      if (cancelled) return;
      if (signedOutOf(reason)) setListing(null);
      setLoading(false); setError(reason instanceof ApiError ? reason.code ?? "gh_failed" : "gh_failed");
    });
    return () => { cancelled = true; };
  }, [refresh, version]);
  const groups = githubGroups(listing ?? { accounts: [], review: [], yours: [], team: [] }, repo);
  const review = githubSearched(groups.review, query);
  const yours = githubSearched(groups.yours, query);
  const team = githubSearched(groups.team, query);
  const words = pullRequestWords(t);

  const row = (pr: GithubPull, fold: ReactNode) => {
    const checks = pr.checks === "failing" || pr.checks === "pending" ? checkMarks[pr.checks] : null;
    const CheckMark = checks?.[0];
    return <div className={`fork-github-row${open?.url === pr.url ? " is-current" : ""}${pr.draft ? " is-draft" : ""}`}>
      <button type="button" className="fork-github-summary" aria-current={open?.url === pr.url ? "true" : undefined} title={pr.title} {...readsAhead(pr)} onClick={() => { openPull(pr); onOpenItem?.(); }}>
        <span className="fork-github-row-title" dir="auto">{pr.draft && <span className="visually-hidden">{t("Draft")}: </span>}{pr.title}</span>
        {checks !== null && CheckMark && <span className={`fork-github-row-mark is-${checks[1]}`} role="img" aria-label={words.checks[pr.checks] ?? ""} title={words.checks[pr.checks] ?? ""}><CheckMark aria-hidden="true" /></span>}
        <span className="fork-github-row-sub">{pr.review === "changes_requested" && <><span className="fork-github-row-review is-failing">{words.reviews.changes_requested}</span> · </>}<span title={pr.repository}>{pr.repository.split("/").pop()} #{pr.number}</span>{pr.author && <> · {pr.author}</>} · {ago(pr.updated_at)}{pr.updated_since_review && <> · <span className="fork-github-row-updated" title={t("New commits since your review")}>{t("New commits")}</span></>}</span>
      </button>
      {fold}
    </div>;
  };
  // a row with the rest of its stack, folded under it until tapped
  const entry = ({ pr, below }: { pr: GithubPull; below: GithubPull[] }) => {
    const whole = below.length > 0 && openStacks.has(pr.stack!.id);
    const stackLabel = `${t("Stack")} +${below.length}`;
    return <li key={pr.url}>
      {row(pr, below.length > 0 && <button type="button" className="fork-github-stack-fold" aria-expanded={whole} aria-label={stackLabel} title={stackLabel} onClick={() => toggleStack(pr.stack!.id)}>
        {whole ? <ChevronUp aria-hidden="true" /> : `+${below.length}`}
      </button>)}
      {whole && <ul className="fork-github-list fork-github-stack-below">{below.map((layer) => <li key={layer.url}>{row(layer, null)}</li>)}</ul>}
    </li>;
  };
  const group = (id: string, label: string, rows: GithubPull[]) => rows.length > 0 && <section className="fork-github-group" aria-label={label}>
    <h3><button type="button" className="fork-github-group-head" aria-expanded={!folded.has(id)} onClick={() => fold(id)}>
      <ChevronRight aria-hidden="true" /><span>{label}</span><span className="fork-github-group-count">{rows.length}</span>
    </button></h3>
    {!folded.has(id) && (() => {
      const entries = githubStacks(rows);
      const ready = entries.filter(({ pr }) => !pr.draft);
      const drafts = entries.filter(({ pr }) => pr.draft);
      // a search looks through the drafts too
      const draftsShown = openDrafts.has(id) || query.trim() !== "";
      return <>
        <ul className="fork-github-list">{ready.map(entry)}</ul>
        {drafts.length > 0 && <button type="button" className="fork-github-group-head fork-github-drafts-head" aria-expanded={draftsShown} onClick={() => toggleDrafts(id)}>
          <ChevronRight aria-hidden="true" /><span>{t("Drafts")}</span><span className="fork-github-group-count">{drafts.length}</span>
        </button>}
        {drafts.length > 0 && draftsShown && <ul className="fork-github-list">{drafts.map(entry)}</ul>}
      </>;
    })()}
  </section>;
  // Search is in the wide column's head, and in the phone's foot.
  const searchLabel = t("Search pull requests");
  const searchOpen = !wide || searchAsked || query !== "";
  const searchField = (searchOpen || wide) && <div className="inbox-search" role="search">
    {!wide && <Search className="inbox-search-glass" aria-hidden="true" />}
    <input ref={search} className="input inbox-search-input" type="search" value={query} placeholder={searchLabel} aria-label={searchLabel}
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (query !== "") setQuery("");
        else if (wide && searchToggle.current?.getClientRects().length) { setSearchAsked(false); searchToggle.current.focus(); }
        else event.currentTarget.blur();
      }} />
    {query !== "" && <button type="button" className="inbox-search-clear" aria-label={t("Clear search|fork")} onClick={() => { setQuery(""); search.current?.focus(); }}><X aria-hidden="true" /></button>}
  </div>;
  const filterButton = groups.repos.length > 1 && <button type="button" className={`icon-button inbox-round inbox-filter-toggle${groups.selected === "" ? "" : " is-on"}`} aria-label={t("Repositories")} title={groups.selected || t("Repositories")}
    aria-haspopup="menu" aria-expanded={repoMenu !== null} onClick={(event) => setRepoMenu(repoMenu === null ? event.currentTarget : null)}><ListFilter aria-hidden="true" /></button>;
  const refreshButton = <button type="button" className="icon-button inbox-round fork-github-refresh" aria-label={t("Refresh")} title={t("Refresh")} disabled={loading} onClick={() => setRefresh((value) => value + 1)}><RefreshCw className={loading && listing !== null ? "fork-github-spin" : undefined} aria-hidden="true" /></button>;
  const shown = review.length + yours.length + team.length;
  return <section className={`fork-github${wide ? " is-wide" : ""}`} aria-label={t("Pull requests")}>
    <header className={`inbox-top${wide && searchOpen ? " is-search-open" : ""}`}>
      {wide ? <>
        {back}
        {searchField}
        <button type="button" ref={searchToggle} className="icon-button inbox-round inbox-search-toggle" aria-label={searchLabel} title={searchLabel} aria-expanded={searchOpen}
          onClick={() => { if (!searchOpen) setSearchAsked(true); else if (query === "") setSearchAsked(false); else search.current?.focus(); }}><Search aria-hidden="true" /></button>
        {filterButton}
        {refreshButton}
      </> : <>
        <button type="button" className="icon-button inbox-round" aria-label={t("Back|fork inbox")} title={t("Back|fork inbox")} onClick={closePlace}><ArrowLeft aria-hidden="true" /></button>
        {refreshButton}
      </>}
    </header>
    {repoMenu !== null && <RowMenu anchor={repoMenu} title={t("Repositories")} choice onClose={() => setRepoMenu(null)}
      items={[["", 0] as const, ...groups.repos].map(([name]) => ({ id: name || "all", label: name ? name.split("/").pop() ?? name : t("All"), icon: name ? FolderGit2 : ListFilter, checked: groups.selected === name, run: () => { setRepo(name); saveGithubRepo(name); } }))} />}
    <div ref={scroll} className="inbox-scroll">
      {error === null && (listing?.failed?.length ?? 0) > 0 && <p className="fork-github-note" role="status">{t("Could not read {accounts}", { accounts: listing!.failed!.join(", ") })}</p>}
      {error !== null && listing !== null && <p className="fork-github-note" role="alert">{errors[error] ?? errors.gh_failed}</p>}
      {listing === null ? loading || error === null ? <PlaceRowsLoading headed label={t("Reading pull requests…")} /> : <PlaceReadFailed words={errors[error] ?? errors.gh_failed!} onRetry={() => setRefresh((value) => value + 1)} />
        : shown > 0 ? <>{group("review", t("Review requested"), review)}{group("yours", t("Yours"), yours)}{group("team", t("Team"), team)}</>
        : <p className="inbox-empty" role="status">{query.trim() !== "" ? t("No pull requests match") : t("Nothing needs you")}</p>}
    </div>
    {!wide && <div className="inbox-foot">
      {filterButton}
      {searchField}
    </div>}
  </section>;
}
