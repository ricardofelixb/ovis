import { HIDDEN_WORKSPACE_ID } from "../../../../packages/protocol/fork/pane.ts";
import type { ConversationTurn, PullRequestEntry, PullRequestListing, SessionSnapshot, WorkspaceCreated, WorkspaceInfo, WorktreeEntry } from "../../../../packages/protocol/protocol.ts";
import { demoGithubFiles, demoGithubPull, demoGithubPulls } from "../../src/fork/github/githubDemo.ts";
import { demoNotes } from "../../src/fork/notes/notesDemo.ts";
import { error, json } from "./respond.ts";

type ForkDemo = {
  snapshot(this: void): SessionSnapshot;
  repositories: ReadonlyMap<string, { repoName: string; repoKey: string; checkouts: readonly Pick<WorktreeEntry, "branch" | "path">[] }>;
  body(this: void): Promise<Record<string, unknown>>;
};

export function forkDemoRoute(url: URL, method: string, demo: ForkDemo): Response | Promise<Response> | undefined {
  const { pathname: path, searchParams: query } = url;
  const { snapshot, repositories, body } = demo;
  if (path === "/api/screen") return error("unavailable", "The demo has no desktop to show.", 404);
  if (path === "/api/speech") return error("unavailable", "The demo cannot read aloud", 503);
  if (path === "/api/fork/notes" || path === "/api/fork/notes/file") return method === "GET" || method === "DELETE" ? demoNotes(method, url, undefined) : body().then((request) => demoNotes(method, url, request));
  // the Pixel office's board, resting on one workspace: two of its pull requests merged today
  if (path === "/api/fork/github/merged") return method === "GET" ? json({ repository: "acme/checkout-api", merged: 2 }) : error("method_not_allowed", "use GET", 400);
  if (path === "/api/fork/github/pulls") return method === "GET" ? json(demoGithubPulls(snapshot().workspaces)) : error("method_not_allowed", "use GET", 400);
  if (path === "/api/fork/github/pull") {
    const pull = demoGithubPull(snapshot().workspaces, url.searchParams.get("repo") ?? "", Number(url.searchParams.get("number")));
    return pull ? json(pull) : error("not_found", "no such pull request in the demo", 404);
  }
  if (path === "/api/fork/github/pull/files") return json({ files: demoGithubFiles() });
  if (path === "/api/fork/github/clone") {
    if (method !== "GET") return error("gh_refused", "The demo clones nothing.", 409);
    const name = (url.searchParams.get("repo") ?? "").split("/")[1] ?? "repo";
    return json({ path: `/home/demo/Projects/${name}`, shown: `~/Projects/${name}`, state: "free" });
  }
  // the demo sends nothing to GitHub; the page shows this in place of GitHub's answer
  if (path === "/api/fork/github/pull/action") return error("gh_refused", "The demo sends nothing to GitHub.", 409);

  if (path === "/api/worktree/pull-requests" || path === "/api/worktree/pull-request-fetch") {
    const listing = path === "/api/worktree/pull-requests";
    if (method !== (listing ? "GET" : "POST")) return error("method_not_allowed", listing ? "use GET" : "use POST", 400);
    return listing ? pullRequests(query.get("workspace_id")) : body().then((request) => pullRequests(request["workspace_id"], request));
  }

  function pullRequests(workspaceId: unknown, request?: Record<string, unknown>): Response {
    const repo = snapshot().workspaces.find((candidate) => candidate.workspace_id === workspaceId)?.worktree;
    const known = repo ? repositories.get(repo.repo_key) : undefined;
    if (!repo || !known) return error("not_git_repository", "the workspace is not in a repository", 404);
    if (request) return json({ ref: `origin/${typeof request["branch"] === "string" ? request["branch"] : ""}` });
    const now = Date.now();
    const rows: Array<Pick<PullRequestEntry, "number" | "title" | "branch" | "draft" | "checks" | "review" | "author"> & { minutes: number }> = [
      { number: 142, title: "Retry the export when the connection drops", branch: "feat/export-guard", draft: false, checks: "passing", review: "approved", author: "demo", minutes: 120 },
      { number: 139, title: "Add the retry flag to the CLI", branch: "feat/retry-flag", draft: true, checks: "pending", review: "none", author: "demo", minutes: 600 },
      { number: 131, title: "Fix the flaky retry test", branch: "fix/flaky-retry-test", draft: false, checks: "failing", review: "changes_requested", author: "maria", minutes: 3000 },
      { number: 127, title: "Document the release steps", branch: "docs/release-steps", draft: false, checks: "passing", review: "review_required", author: "maria", minutes: 9000 },
    ];
    return json({
      repository: `demo/${known.repoName}`,
      account: "demo",
      pull_requests: rows.map(({ minutes, ...row }) => {
        const checkout = known.checkouts.find((candidate) => candidate.branch === row.branch);
        const open = checkout && snapshot().workspaces.find((candidate) => candidate.worktree?.repo_key === known.repoKey && candidate.worktree.checkout_path === checkout.path);
        return { ...row, url: `https://github.com/demo/${known.repoName}/pull/${row.number}`, fork: false, updated_at: new Date(now - minutes * 60_000).toISOString(), checkout: checkout ? { path: checkout.path, open_workspace_id: open?.workspace_id ?? null } : null };
      }),
    } satisfies PullRequestListing);
  }
}

/** The hidden workspace stays last, outside the visible move indices. */
export function demoWorkspaceIndex(workspaces: readonly WorkspaceInfo[]): number {
  const hidden = workspaces.findIndex((workspace) => workspace.workspace_id === HIDDEN_WORKSPACE_ID);
  return hidden === -1 ? workspaces.length : hidden;
}

type HiddenDemo = {
  snapshot(this: void): SessionSnapshot;
  createDemoWorkspace(this: void, cwd: string, label: string, agent: string | null, worktree?: NonNullable<WorkspaceInfo["worktree"]>, id?: string): WorkspaceCreated;
  addAgent(this: void, pane: SessionSnapshot["panes"][number]): void;
  keyOfPane: Map<string, string>;
  chats: Map<string, { turns: ConversationTurn[]; metadata: { model: string; reasoning_effort: string } }>;
};

// A hidden hc terminal for the fork's inbox scenario, separate from the ordinary demo roster.
export function addHiddenDemo({ createDemoWorkspace, snapshot, addAgent, keyOfPane, chats }: HiddenDemo): void {
  if (new URLSearchParams(location.search).get("demo_hidden") !== "1") return;
  const hiddenDemo = createDemoWorkspace("/home/demo/assistant", "assistant", null, undefined, HIDDEN_WORKSPACE_ID);
  const hiddenPane = snapshot().panes.find((pane) => pane.pane_id === hiddenDemo.pane_id)!;
  Object.assign(hiddenPane, { label: "Personal assistant", agent: "claude", agent_status: "idle", ovis_hidden: true });
  addAgent(hiddenPane);
  keyOfPane.set(hiddenPane.pane_id, hiddenPane.pane_id);
  chats.set(hiddenPane.pane_id, { turns: [], metadata: { model: "claude-opus-5-5", reasoning_effort: "medium" } });
}
