import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, ChevronUp, CircleDot, CircleX, RefreshCw, Search, X } from "lucide-react";

import type { GithubPull, GithubPulls } from "../../../../packages/protocol/github.ts";
import type { WorktreeOpened } from "../../../../packages/protocol/protocol.ts";
import { ApiError } from "@ovis/sdk/host";
import { go } from "../../go.ts";
import type { ScreenProps } from "../../main.tsx";
import { TOOL, useNarrow } from "../../parts.tsx";
import { isOn, linkTo, ownOf, panesOf, todays, workspacesOf } from "../../pcs.ts";
import type { PcView } from "../../pc.ts";
import { INPUT } from "../../settings-parts.tsx";
import { HOME, SERVED } from "../../way.ts";
import { useDeviceChoices } from "../device-choices.ts";
import { getJson } from "../http.ts";
import { onPlaceListsForgotten, signedOutOf } from "../place-list.ts";
import { PlaceLoading, PlaceReadFailed, PlaceTitle } from "../place-parts.tsx";
import { ago, forgetGithubPages, githubGroups, githubPageCache, githubSearched, githubStacks, keptGithubList, loadGithubRepo, readFor, readGithubPage, saveGithubRepo, useKeptScroll, type OpenGithubPull } from "./github.ts";
import { GithubPullPage } from "./GithubPull.tsx";
import { pullPath } from "./pull-links.ts";
import { pullRequestWords } from "./pullRequestWords.ts";
import { t } from "./words.ts";
import "./GithubInbox.css";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const emit = () => { for (const listener of listeners) listener(); };

const rowsOf = (listing: GithubPulls, repository: string): GithubPull[] =>
  [...listing.review, ...listing.yours, ...listing.team ?? []].filter((row) => row.repository.toLowerCase() === repository.toLowerCase());

/** The row an address stands for: the list's own when it has one, else a placeholder its page fills in, with the account
    and workspace the list knows its repository by. */
function rowFor(listing: GithubPulls | null, repository: string, number: number, placing: boolean): OpenGithubPull {
  const rows = listing === null ? [] : rowsOf(listing, repository);
  const listed = rows.find((row) => row.number === number);
  if (listed) return placing ? listed : { ...listed, placing: false };
  return { repository, number, url: `https://github.com/${repository}/pull/${number}`, title: `${repository} #${number}`, branch: "", author: null, draft: false, fork: false,
    updated_at: "", checks: "none", review: "none", checkout: null, account: rows[0]?.account, workspace_id: rows.find((row) => row.workspace_id)?.workspace_id, placing };
}

const closePull = (): void => go(`${HOME}/github`);
const pullPageActions = {
  close: closePull,
  openSibling: (repository: string, number: number): void => go(pullPath(repository, number), true),
  refreshListing: refreshGithubListing,
};

export function GithubScreen({ pcs, at }: ScreenProps) {
  const { pullRequests } = useDeviceChoices(), narrow = useNarrow(), pc = ownOf(pcs);
  const on = pullRequests && SERVED && isOn(pc);
  if (!on) return <main className="pane h-full bg-panel"><PlaceTitle title={t("Pull requests")} /></main>;
  return <Github pc={pc} pcs={pcs} wide={!narrow} repository={at.owner === undefined ? null : `${at.owner}/${at.repo}`} number={Number(at.number)} />;
}

function Github({ pc, pcs, wide, repository, number }: { pc: PcView; pcs: ScreenProps["pcs"]; wide: boolean; repository: string | null; number: number }) {
  useListingVersion();
  const listing = useLastListing();
  const [unlisted, setUnlisted] = useState(false);
  const named = repository !== null;
  // a list not read yet is read behind a page, for the workspace of its repository
  useEffect(() => { if (named && listingCache === null) readListing().catch(() => setUnlisted(true)); }, [named]);
  const row = named ? rowFor(listing, repository, number, listingCache === null && !unlisted) : null;
  const [opened, setOpened] = useState<WorktreeOpened | null>(null);
  // the new tab's pane is named a moment after the PC has opened it
  useEffect(() => {
    if (opened === null) return;
    const pane = workspacesOf(pc).flatMap((workspace) => panesOf(pc, workspace)).find((one) => todays(one) === opened.pane_id);
    if (pane) go(linkTo(pc, pane.id));
  }, [opened, pc, pcs]);
  return <main className="pane fork-github-screen flex h-full min-h-0 bg-panel">
    {(wide || row === null) && <GithubInbox wide={wide} current={row?.url ?? null} />}
    {row !== null ? <div className="fork-github-pane"><GithubPullPage key={row.url} actions={pullPageActions} pull={row} wide={wide} watching={pc.watch} onOpened={setOpened} /></div>
      : wide && <p className="inbox-unchosen" role="status">{t("Choose a pull request to open it here.")}</p>}
  </main>;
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
      emit();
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
function refreshGithubListing(): void { listingCache = null; listingRead = null; listingVersion += 1; emit(); }
onPlaceListsForgotten(() => { clearTimeout(resting); forgetListing(); forgetGithubPages(); });
/** The list as it is now; an earlier visit's is read once from this device. */
function useLastListing(): GithubPulls | null {
  const held = useSyncExternalStore(subscribe, () => listingCache?.value ?? null, () => null);
  const kept = useMemo(() => keptGithubList.read(), []);
  return held ?? kept;
}
const useListingVersion = () => useSyncExternalStore(subscribe, () => listingVersion, () => 0);

/** A pointer resting on a row, or a finger pressing it, this long reads its page ahead; one passing over, or a scroll, does not. */
const REST_MS = 100;
let resting: ReturnType<typeof setTimeout> | undefined;
const readsAhead = (row: GithubPull) => ({
  onPointerEnter: () => {
    clearTimeout(resting);
    resting = setTimeout(() => {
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

function GithubInbox({ wide, current }: { wide: boolean; current: string | null }) {
  const [listing, setListing] = useState<GithubPulls | null>(() => lastListing()?.value ?? null);
  const [repo, setRepo] = useState(loadGithubRepo);
  const [refresh, setRefresh] = useState(0);
  const version = useListingVersion();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQueryState] = useState(searched);
  const setQuery = (next: string): void => { searched = next; setQueryState(next); };
  const search = useRef<HTMLInputElement>(null);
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
  const words = pullRequestWords();

  const row = (pr: GithubPull, fold: ReactNode) => {
    const checks = pr.checks === "failing" || pr.checks === "pending" ? checkMarks[pr.checks] : null;
    const CheckMark = checks?.[0];
    return <div className={`fork-github-row${current === pr.url ? " is-current" : ""}${pr.draft ? " is-draft" : ""}`}>
      <button type="button" className="fork-github-summary" aria-current={current === pr.url ? "true" : undefined} title={pr.title} {...readsAhead(pr)} onClick={() => go(pullPath(pr.repository, pr.number))}>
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
  const searchLabel = t("Search pull requests");
  const searchField = <div className="flex min-w-0 flex-1 items-center gap-1" role="search">
    <Search size={16} className="flex-none text-dim" aria-hidden="true" />
    <input ref={search} className={`${INPUT} min-w-0 flex-1`} type="search" value={query} placeholder={searchLabel} aria-label={searchLabel}
      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (query !== "") setQuery("");
        else event.currentTarget.blur();
      }} />
    {query !== "" && <button type="button" className={TOOL} aria-label={t("Clear search|fork")} onClick={() => { setQuery(""); search.current?.focus(); }}><X size={16} aria-hidden="true" /></button>}
  </div>;
  const filter = groups.repos.length > 1 && <select className={`${INPUT} max-w-32`} aria-label={t("Repositories")} value={groups.selected} onChange={(event) => { setRepo(event.target.value); saveGithubRepo(event.target.value); }}>
    <option value="">{t("All")}</option>
    {groups.repos.map(([name]) => <option key={name} value={name}>{name.split("/").pop()}</option>)}
  </select>;
  const refreshButton = <button type="button" className={TOOL} aria-label={t("Refresh")} title={t("Refresh")} disabled={loading} onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={16} className={loading && listing !== null ? "fork-github-spin" : undefined} aria-hidden="true" /></button>;
  const shown = review.length + yours.length + team.length;
  return <section className={`fork-github${wide ? " is-wide" : ""}`} aria-label={t("Pull requests")}>
    <PlaceTitle title={t("Pull requests")}>{refreshButton}</PlaceTitle>
    <div className="flex items-center gap-2 px-3 py-1">{searchField}{filter}</div>
    <div ref={scroll} className="inbox-scroll">
      {error === null && (listing?.failed?.length ?? 0) > 0 && <p className="fork-github-note" role="status">{t("Could not read {accounts}", { accounts: listing!.failed!.join(", ") })}</p>}
      {error !== null && listing !== null && <p className="fork-github-note" role="alert">{errors[error] ?? errors.gh_failed}</p>}
      {listing === null ? loading || error === null ? <PlaceLoading label={t("Reading pull requests…")} /> : <PlaceReadFailed words={errors[error] ?? errors.gh_failed!} onRetry={() => setRefresh((value) => value + 1)} />
        : shown > 0 ? <>{group("review", t("Review requested"), review)}{group("yours", t("Yours"), yours)}{group("team", t("Team"), team)}</>
        : <p className="inbox-empty" role="status">{query.trim() !== "" ? t("No pull requests match") : t("Nothing needs you")}</p>}
    </div>
  </section>;
}
