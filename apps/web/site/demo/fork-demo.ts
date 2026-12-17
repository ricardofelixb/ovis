import { HIDDEN_WORKSPACE_ID } from "../../../../packages/protocol/fork/pane.ts";
import type { ConversationTurn, SessionSnapshot, WorkspaceCreated, WorkspaceInfo } from "../../../../packages/protocol/protocol.ts";
import { demoGithubFiles, demoGithubPull, demoGithubPulls } from "../../src/fork/github/githubDemo.ts";
import { demoNotes } from "../../src/fork/notes/notesDemo.ts";
import { error, json } from "./respond.ts";

type ForkDemo = {
  snapshot(this: void): SessionSnapshot;
  repositories: ReadonlyMap<string, unknown>;
  body(this: void): Promise<Record<string, unknown>>;
};

export function forkDemoRoute(url: URL, method: string, demo: ForkDemo): Response | Promise<Response> | undefined {
  const { pathname: path } = url;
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

  if (path === "/api/worktree/pull-request-fetch") {
    if (method !== "POST") return error("method_not_allowed", "use POST", 400);
    return body().then((request) => {
      const repo = snapshot().workspaces.find((candidate) => candidate.workspace_id === request["workspace_id"])?.worktree;
      if (!repo || !repositories.has(repo.repo_key)) return error("not_git_repository", "the workspace is not in a repository", 404);
      return json({ ref: `origin/${typeof request["branch"] === "string" ? request["branch"] : ""}` });
    });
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
