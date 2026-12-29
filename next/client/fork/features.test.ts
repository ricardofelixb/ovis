import { expect, it } from "bun:test";
import type { GithubPull, GithubPulls } from "../../../packages/protocol/github.ts";
import { openPage } from "../../bridge/lib/page.fixture.ts";

// The client reads `window` as it loads.
const loading = openPage();
loading.setGlobals({ matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
const { githubGroups, githubStacks } = await import("./github/github.ts");
const { parentTabs } = await import("./group-tabs.tsx");
const { splitWords } = await import("./word-fade.tsx");
await loading.close();

const tab = (id: string, parent?: string, pinned = false) => ({ tab: { id } as never, ids: [id], on: false, pinned, panes: [{ id, ...(parent === undefined ? {} : { parent }) } as never] });

it("folds job agent tabs under the tab of their root parent", () => {
  const roots = parentTabs([tab("review", "parent"), tab("other"), tab("parent"), tab("grandchild", "review")], null);
  expect([...roots]).toEqual([["review", "parent"], ["grandchild", "parent"]]);
});

it("keeps orphans, cycles, pinned tabs and the one being renamed in sight", () => {
  expect(parentTabs([tab("orphan", "gone"), tab("self", "self"), tab("a", "b"), tab("b", "a")], null).size).toBe(0);
  expect(parentTabs([tab("parent"), tab("job", "parent", true)], null).size).toBe(0);
  expect(parentTabs([tab("parent"), tab("job", "parent")], "tab:job").size).toBe(0);
});

it("cuts a reply into words, each CJK character its own", () => {
  expect(splitWords("one two  three")).toEqual(["one ", "two  ", "three"]);
  expect(splitWords("ok 漢字")).toEqual(["ok ", "漢", "字"]);
});

const row = (repository: string, number: number): GithubPull => ({ repository, number, title: "Title", url: `https://github.com/${repository}/pull/${number}`, branch: "topic", author: "me", draft: false, fork: false, updated_at: `2026-01-0${number}`, checks: "none", review: "none", checkout: null });
const listing: GithubPulls = { accounts: ["me"], review: [row("a/one", 1), row("b/two", 3)], yours: [row("a/one", 2), row("b/two", 3)], team: [row("a/one", 4)] };

it("repo chips count unique PRs, default to All and filter both sorted groups", () => {
  const all = githubGroups(listing, "missing/repo");
  expect(all.selected).toBe("");
  expect(all.repos).toEqual([["a/one", 3], ["b/two", 1]]);
  expect(all.team.map((pr) => pr.number)).toEqual([4]);
  expect(all.review.map((pr) => pr.number)).toEqual([3, 1]);
  expect(all.yours.map((pr) => pr.number)).toEqual([3, 2]);
  expect(githubGroups(listing, "a/one").review.map((pr) => pr.number)).toEqual([1]);
  expect(githubGroups(listing, "a/one").yours.map((pr) => pr.number)).toEqual([2]);
});

it("shows a stack as its top pull request, where its latest one is, with the rest under it top down", () => {
  const layer = (number: number, position: number, id = "s"): GithubPull => ({ ...row("a/one", number), stack: { id, position, size: 3 } });
  const alone = row("b/two", 9);
  const rows = [layer(12, 2), alone, layer(13, 3), layer(11, 1), layer(21, 1, "t")];
  expect(githubStacks(rows).map(({ pr, below }) => [pr.number, below.map((under) => under.number)])).toEqual([[13, [12, 11]], [9, []], [21, []]]);
});
