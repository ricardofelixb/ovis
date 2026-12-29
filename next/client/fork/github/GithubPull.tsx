import { type ReactNode, useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronDown, CircleAlert, CircleCheck, CircleDot, CircleSlash, CircleX, ExternalLink as ExternalLinkIcon, FileDiff, GitBranch, GitCommitHorizontal, GitMerge, GitPullRequest, GitPullRequestClosed, GitPullRequestDraft, LoaderCircle, MessageSquare, X } from "lucide-react";

import type { GithubCheck, GithubPullDetail } from "../../../../packages/protocol/github.ts";
import type { WorktreeOpened } from "../../../../packages/protocol/protocol.ts";
import { ApiError } from "@ovis/sdk/host";
import { t } from "./words.ts";
import { createWorkspacesRequests } from "@ovis/sdk/host-workspaces";
import { http, sendJson } from "../http.ts";
import { BTN } from "../../buttons.ts";
import { TOOL } from "../../parts.tsx";
import { Segmented } from "../../settings-parts.tsx";
import { machinePath } from "../../../../packages/protocol/machines.ts";
import { GithubClose, GithubMerge, GithubReply } from "./GithubActions.tsx";
import { GithubConversation, type JumpToLine } from "./GithubConversation.tsx";
import { GithubMarkdown } from "./GithubMarkdown.tsx";
import { GithubCloneDialog } from "./GithubClone.tsx";
import { GithubFiles, prefetchPatches, type FilesJump } from "./GithubFiles.tsx";
import { ago, forgetGithubPages, githubPageCache, keptGithubList, readFor, readGithubPage, useKeptScroll, type GithubPageRead, type OpenGithubPull } from "./github.ts";
import { pullRequestWords } from "./pullRequestWords.ts";
import { PlaceReadFailed, PlaceLoading } from "../place-parts.tsx";
import { signedOutOf } from "../place-list.ts";
import "./GithubPull.css";

const workspaces = createWorkspacesRequests(http);

const { createWorktree, listWorktrees, openWorktree } = workspaces;

/** Fetch the branch from origin and return the ref a worktree starts from. */
async function fetchPullRequestBranch(workspaceId: string, branch: string): Promise<{ ref: string }> {
  const response = await sendJson(machinePath("local", "worktree/pull-request-fetch"), "POST", { workspace_id: workspaceId, branch });
  return (await response.json()) as { ref: string };
}

function stateOf(detail: Pick<GithubPullDetail, "state" | "draft">) {
  if (detail.state === "merged") return { icon: GitMerge, label: t("Merged"), tone: "merged" };
  if (detail.state === "closed") return { icon: GitPullRequestClosed, label: t("Closed"), tone: "closed" };
  if (detail.draft) return { icon: GitPullRequestDraft, label: t("Draft"), tone: "draft" };
  return { icon: GitPullRequest, label: t("Open"), tone: "open" };
}

type Tab = "overview" | "conversation" | "checks" | "files";
/** The tab each pull request was left on, so coming back to it opens where it was. */
const tabs = new Map<string, Tab>();

const reviewIcons = { approved: Check, changes_requested: X, commented: MessageSquare, requested: CircleDot } as const;

function MergeIcon({ merge }: { merge: GithubPullDetail["merge"] }) {
  const Icon = merge === "clean" ? GitMerge : merge === "conflicts" || merge === "blocked" ? CircleAlert : merge === "unknown" ? LoaderCircle : CircleDot;
  return <Icon className={merge === "unknown" ? "fork-github-spin" : undefined} aria-hidden="true" />;
}

/** "4m 12s" */
function span(from: string | null, to: string | null): string | null {
  if (!from) return null;
  const seconds = Math.max(0, Math.round(((to ? Date.parse(to) : Date.now()) - Date.parse(from)) / 1000));
  if (!Number.isFinite(seconds)) return null;
  const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60), rest = seconds % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : minutes > 0 ? `${minutes}m ${rest}s` : `${rest}s`;
}

const checkIcons = { passing: CircleCheck, failing: CircleX, pending: LoaderCircle, skipped: CircleSlash } as const;
/** Every check, problems first: the failing and running ones always shown, the passing and skipped ones folded behind their count when asked. */
function ChecksBox({ checks }: { checks: GithubCheck[] }) {
  const [open, setOpen] = useState(true);
  if (checks.length === 0) return <p className="fork-github-pull-dim">{t("No checks")}</p>;
  const counts = { failing: 0, pending: 0, passing: 0, skipped: 0 };
  for (const check of checks) counts[check.outcome]++;
  const settled = counts.passing + counts.skipped;
  const shown = open ? checks : checks.filter((check) => check.outcome === "failing" || check.outcome === "pending");
  const summary = [counts.failing > 0 && t("{count} failing", { count: counts.failing }), counts.pending > 0 && t("{count} running", { count: counts.pending }),
    counts.passing > 0 && t("{count} passing", { count: counts.passing }), counts.skipped > 0 && t("{count} skipped", { count: counts.skipped })].filter(Boolean).join(" · ");
  return <div className="fork-github-checks">
    <button type="button" className={`fork-github-checks-head is-${counts.failing > 0 ? "failing" : counts.pending > 0 ? "pending" : "passing"}`} aria-expanded={open} disabled={settled === 0} onClick={() => setOpen(!open)}>
      <span>{summary}</span>{settled > 0 && <ChevronDown className={open ? "is-open" : undefined} aria-hidden="true" />}
    </button>
    {shown.length > 0 && <ul>{shown.map((check, index) => {
      const Icon = checkIcons[check.outcome];
      const time = check.outcome === "pending" ? span(check.started_at, null) : span(check.started_at, check.completed_at);
      const inner = <>
        <Icon className={`is-${check.outcome}${check.outcome === "pending" ? " fork-github-spin" : ""}`} aria-hidden="true" />
        <span className="fork-github-check-name"><span dir="auto">{check.name}</span>{check.workflow && <span className="fork-github-pull-dim">{check.workflow}</span>}{check.description && <span className="fork-github-pull-dim">{check.description}</span>}</span>
        {check.required && <span className="fork-github-required">{t("Required")}</span>}
        {time && <span className="fork-github-pull-dim fork-github-check-time">{time}</span>}
      </>;
      return <li key={`${check.name}:${index}`}>{check.url ? <a target="_blank" rel="noopener noreferrer" href={check.url}>{inner}</a> : <span>{inner}</span>}</li>;
    })}</ul>}
  </div>;
}

/** The stack it is part of, top first as GitHub draws it, down to the branch they all land on; another one opens here. */
function StackBox({ detail, openSibling }: { detail: GithubPullDetail; openSibling: PullPageActions["openSibling"] }) {
  if (!detail.stack) return null;
  return <section className="fork-github-stack" aria-label={t("Stack")}>
    <ol>{[...detail.stack.pulls].reverse().map((entry) => {
      const state = stateOf(entry);
      const inner = <><state.icon className={`is-${state.tone}`} aria-label={state.label} /><span className="fork-github-pull-dim">#{entry.number}</span><span className="fork-github-stack-title" dir="auto">{entry.title}</span></>;
      return <li key={entry.number}>{entry.number === detail.number ? <span aria-current="page">{inner}</span>
        : <button type="button" onClick={() => openSibling(detail.repository, entry.number)}>{inner}</button>}</li>;
    })}
    <li><span className="fork-github-pull-dim"><GitBranch aria-hidden="true" /><code>{detail.stack.base}</code></span></li></ol>
  </section>;
}

/** What the list's row already says, where the page will say it, while the page is read. */
function PullFromRow({ row, tabs }: { row: OpenGithubPull; tabs: ReactNode }) {
  const state = stateOf({ state: "open", draft: row.draft });
  const checks = pullRequestWords().checks[row.checks];
  const CheckIcon = row.checks === "none" ? null : checkIcons[row.checks];
  return <>
    {/* a followed link has no row: only its repository and number are known */}
    {row.branch !== "" && <>
      <div className="fork-github-pull-meta">
        <span className={`fork-github-state is-${state.tone}`}><state.icon aria-hidden="true" />{state.label}</span>
        <span>{row.author ?? t("Someone")} · {row.branch}</span>
        <span className="fork-github-pull-dim">{t("Updated {when}", { when: ago(row.updated_at) })}</span>
      </div>
      <div className="fork-github-merge-row is-loading">
        {CheckIcon && <p className={`fork-github-merge is-checks-${row.checks}`}><CheckIcon aria-hidden="true" />{checks}</p>}
      </div>
      {tabs}
    </>}
    <PlaceLoading className="fork-github-tab-page" label={t("Reading the pull request…")} />
  </>;
}

/** A tab's name with its count, when there is one. */
const counted = (label: string, count: number): string => count > 0 ? `${label} ${count}` : label;

type PullPageActions = { close(this: void): void; openSibling(this: void, repository: string, number: number): void; refreshListing(): void };

/** A page read this recently is shown as it is, not read again. */
const FRESH_MS = 5000;

/** One pull request, drawn from GitHub's API in Ovis's own design: the wide pane's page, or the phone's screen. */
export function GithubPullPage({ pull: row, wide, watching, actions, onOpened }: { pull: OpenGithubPull; wide: boolean; watching: boolean; actions: PullPageActions; onOpened(this: void, opened: WorktreeOpened): void }) {
  const [last, setLast] = useState<GithubPageRead | null>(() => githubPageCache.get(row.url) ?? null);
  const read = readFor(row, last);
  const detail = read?.detail ?? null;
  // a followed link knows only the repository and number: the page itself says the rest, and which account read it
  const pull: OpenGithubPull = read === null || detail === null ? row : { ...row, account: read.account, branch: detail.head, fork: detail.fork, title: detail.title };
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTabState] = useState<Tab>(() => tabs.get(pull.url) ?? "overview");
  const setTab = (next: Tab): void => { tabs.set(pull.url, next); setTabState(next); };
  const [jump, setJump] = useState<FilesJump | null>(null);
  // each tab of each pull request opens where it was scrolled to
  const scroll = useKeptScroll<HTMLDivElement>(`${pull.url}#${tab}`, detail !== null);
  const jumpTo: JumpToLine = (thread) => {
    if (thread.line === null) return;
    setJump({ path: thread.path, side: thread.side, line: thread.line, seq: (jump?.seq ?? 0) + 1 });
    setTab("files");
  };
  // bumped after an action, so the page is read again and shows what GitHub made of it
  const [reload, setReload] = useState(0);
  const acted = (): void => {
    const kept = githubPageCache.get(row.url);
    if (kept) kept.at = 0;
    setReload((value) => value + 1); actions.refreshListing();
  };
  useEffect(() => {
    const kept = readFor(row, githubPageCache.get(row.url));
    if (reload === 0 && kept && Date.now() - kept.at < FRESH_MS) { setLast(kept); return; }
    let cancelled = false;
    setError(null);
    // after an action, as the account that acted; a page opened with none named is any's that can read it now
    const account = row.account ?? (reload > 0 ? read?.account : undefined);
    readGithubPage(row, account, reload > 0).then(
      (page) => {
        if (cancelled) return;
        setLast(page);
        if (!watching) prefetchPatches({ ...row, account: page.account }, page.detail);
      },
      (reason: unknown) => {
        const refused = signedOutOf(reason);
        // the list may still show what that account read
        if (refused) { forgetGithubPages(); keptGithubList.set(null); actions.refreshListing(); }
        const code = reason instanceof ApiError ? reason.code ?? "gh_failed" : "gh_failed";
        if (cancelled) return;
        // the copy kept stays up through a failed read, but not through a refused one
        if (refused) setLast(null);
        if (refused || kept === null) setError(code);
      },
    );
    return () => { cancelled = true; };
  }, [row.repository, row.number, row.account, row.url, reload]);

  const [cloning, setCloning] = useState(false);
  const checkout = async (workspaceId: string): Promise<void> => {
    // Branch names alone cannot establish which fork a local checkout belongs to.
    if (pull.fork || busy || watching) return;
    setBusy(true); setError(null);
    try {
      // Re-read local checkouts when pressed, rather than assuming a branch isn't already open.
      const listing = await listWorktrees(workspaceId, "local");
      const existing = listing.worktrees.find((entry) => entry.branch === pull.branch && !entry.is_prunable);
      let opened: WorktreeOpened;
      if (existing) opened = await openWorktree({ workspace_id: workspaceId, path: existing.path }, "local");
      else {
        // Creation must start at the main checkout, even when only a linked workspace is open.
        let source = listing.source.source_workspace_id ?? workspaceId;
        if (!listing.source.source_workspace_id && listing.source.source_checkout_path !== listing.source.repo_root) {
          source = (await openWorktree({ workspace_id: workspaceId, path: listing.source.repo_root }, "local")).workspace_id;
        }
        const { ref } = await fetchPullRequestBranch(source, pull.branch);
        opened = await createWorktree({ workspace_id: source, branch: pull.branch, base: ref }, "local");
      }
      onOpened(opened);
    } catch { setError("checkout_failed"); }
    finally { setBusy(false); }
  };

  const errors: Record<string, string> = {
    gh_missing: t("Install gh on this PC"), gh_signed_out: t("Sign in on this PC with gh auth login"),
    rate_limited: t("GitHub is limiting requests; try again later"), checkout_failed: t("Could not check out this pull request"),
  };
  // nothing to show but why; a failed Checkout is said above what there is
  const unread = detail === null && error !== null && error !== "checkout_failed";
  const state = detail && stateOf(detail);
  const mergeWords = {
    clean: t("Ready to merge"), conflicts: t("Conflicts with {base}", { base: detail?.base ?? "" }), behind: t("Behind {base}", { base: detail?.base ?? "" }),
    blocked: t("Merging is blocked"), unstable: t("Some checks are not passing"), draft: t("Draft: not ready to merge"), unknown: t("Checking whether it can merge…"),
  };
  const reviewWords = { approved: t("Approved"), changes_requested: t("Changes requested"), commented: t("Commented"), requested: t("Review requested") };

  // wide, it is there before the page is read; on a phone the merge buttons would land under the finger picking a tab
  const tabBar = <div className="fork-github-tabs">
    <Segmented<Tab> label={t("Pull request")} value={tab} onChange={setTab} options={[
      { value: "overview", label: t("Overview") },
      { value: "conversation", label: counted(t("Conversation"), detail?.conversation?.length ?? 0) },
      { value: "checks", label: counted(t("Checks"), detail?.check_list.length ?? 0) },
      { value: "files", label: counted(t("Files"), detail?.changed_files ?? 0) },
    ]} />
  </div>;

  return <article className={`fork-github-pull${wide ? " is-wide" : ""}`} aria-label={pull.title}>
    <header className="fork-github-pull-top">
      {!wide && <button type="button" className={TOOL} aria-label={t("Back|fork inbox")} title={t("Back|fork inbox")} onClick={actions.close}><ArrowLeft aria-hidden="true" /></button>}
      <span className="fork-github-pull-where">{pull.repository} · #{pull.number}</span>
      {!watching && !pull.placing && pull.branch !== "" && !pull.fork && <button type="button" className={BTN} disabled={busy}
        onClick={() => { if (pull.workspace_id) void checkout(pull.workspace_id); else setCloning(true); }}>
        {busy ? t("Checking out…") : pull.workspace_id ? t("Checkout") : t("Clone and checkout")}</button>}
      {cloning && <GithubCloneDialog pull={pull} onClose={() => setCloning(false)}
        onOpened={(workspaceId) => { setCloning(false); actions.refreshListing(); void checkout(workspaceId); }} />}
      <a target="_blank" rel="noopener noreferrer" data-github-external="" className={TOOL} href={pull.url} aria-label={t("Open on GitHub")} title={t("Open on GitHub")}><ExternalLinkIcon aria-hidden="true" /></a>
    </header>
    <div ref={scroll} className="fork-github-pull-scroll">
      <h1 dir="auto">{pull.title}</h1>
      {error !== null && !unread && <p className="fork-github-pull-error" role="alert">{errors[error] ?? t("Could not read this pull request")}</p>}
      {detail === null ? unread ? <PlaceReadFailed words={errors[error] ?? t("Could not read this pull request")} onRetry={() => setReload((value) => value + 1)} /> : <PullFromRow row={row} tabs={wide && tabBar} /> : <>
        <div className="fork-github-pull-meta">
          {state && <span className={`fork-github-state is-${state.tone}`}><state.icon aria-hidden="true" />{state.label}</span>}
          <span>{t("{author} wants to merge into {base} from {head}", { author: detail.author ?? t("Someone"), base: detail.base, head: detail.head })}</span>
          <span className="fork-github-pull-dim">{t("Updated {when}", { when: ago(detail.updated_at) })}</span>
        </div>
        {detail.state !== "merged" && <div className="fork-github-merge-row">
          {detail.state === "open" && <p className={`fork-github-merge is-${detail.merge}`}><MergeIcon merge={detail.merge} />{mergeWords[detail.merge]}</p>}
          {/* a press waiting to be confirmed was for the account it was made as */}
          <div key={pull.account} className="fork-github-merge-actions">
            {detail.state === "open" && <GithubMerge pull={pull} detail={detail} watching={watching} onDone={acted} />}
            <GithubClose pull={pull} detail={detail} watching={watching} onDone={acted} />
          </div>
        </div>}
        {tabBar}
        {tab === "overview" && <>
          <ul className="fork-github-facts">
            <li><GitCommitHorizontal aria-hidden="true" />{t("{count} commits", { count: detail.commits })}</li>
            <li><FileDiff aria-hidden="true" />{t("{count} files", { count: detail.changed_files })} <span className="is-added">+{detail.additions}</span> <span className="is-removed">−{detail.deletions}</span></li>
            <li><GitBranch aria-hidden="true" /><code>{detail.head}</code></li>
          </ul>
          <StackBox detail={detail} openSibling={actions.openSibling} />
          {detail.labels.length > 0 && <ul className="fork-github-labels">{detail.labels.map((label) => <li key={label.name} style={{ ["--label" as string]: `#${label.color}` }}>{label.name}</li>)}</ul>}
          <section className="fork-github-status" aria-label={t("Reviews")}>
            {detail.reviewers.length === 0 ? <p className="fork-github-pull-dim fork-github-reviews-none">{t("No review yet")}</p>
              : <ul className="fork-github-reviewers">{detail.reviewers.map((reviewer) => {
                const Icon = reviewIcons[reviewer.state];
                return <li key={reviewer.login} className={`is-${reviewer.state}`} title={reviewWords[reviewer.state]}><Icon aria-hidden="true" />{reviewer.login}<span className="fork-github-pull-dim">{reviewWords[reviewer.state]}</span></li>;
              })}</ul>}
          </section>
          <section className="fork-github-body" aria-label={t("Description")}>
            {detail.body.trim() ? <GithubMarkdown>{detail.body}</GithubMarkdown> : <p className="fork-github-pull-dim">{t("No description.")}</p>}
          </section>
        </>}
        {tab === "conversation" && <section className="fork-github-tab-page" aria-label={t("Conversation")}><GithubConversation entries={detail.conversation ?? []} onJump={jumpTo} /><GithubReply key={pull.url} pull={pull} detail={detail} watching={watching} onDone={acted} /></section>}
        {tab === "checks" && <section className="fork-github-tab-page" aria-label={t("Checks")}><ChecksBox checks={detail.check_list} /></section>}
        {tab === "files" && <section className="fork-github-tab-page" aria-label={t("Files")}><GithubFiles key={`${pull.url}@${detail.base}@${detail.head_sha}`} pull={pull} detail={detail} jump={jump} /></section>}
      </>}
    </div>
  </article>;
}
