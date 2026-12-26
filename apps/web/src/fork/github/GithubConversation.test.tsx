import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";
import { act } from "react";
import type { GithubEntry, GithubPullDetail } from "../../../../../packages/protocol/github.ts";
import { actUntil, openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { GithubConversation } from "./GithubConversation.tsx";
import { GithubPullPage } from "./GithubPull.tsx";
import { forgetGithubPages, type OpenGithubPull } from "./github.ts";
import { setPullLinkOpener } from "./pullLinks.ts";

let page: Page;
const saved = new Map<string, PropertyDescriptor | undefined>();

beforeEach(() => {
  for (const key of ["fetch", "cancelAnimationFrame", "ResizeObserver"]) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  }
  page = openPage();
  Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: () => {} });
  Object.defineProperty(globalThis, "ResizeObserver", { configurable: true, value: page.window.ResizeObserver });
  window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ pullRequests: true }));
});

afterEach(async () => {
  setSystemTime();
  await page.close();
  forgetGithubPages();
  setPullLinkOpener(null);
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

const commentEntry = (body: string, author = "vercel"): GithubEntry => ({
  kind: "comment",
  author,
  at: "2026-12-25T23:20:00.000Z",
  body,
  url: "https://github.com/owner/repo/pull/1#issuecomment-1",
});

const VERCEL_COMMENT = [
  "[vc]: #zMhe8Y9Q1IVN4P/mLDufWBap9t/kAqe1xhY5bXe6ick=:eyJpc01vbm9yZXBvIjp0cnVlfQ==",
  "The latest updates on your projects. Learn more about [Vercel for GitHub](https://vercel.link/github-learn-more).",
  "",
  "<details><summary>5 Skipped Deployments</summary>",
  "",
  "| Project | Deployment | Actions | Updated (UTC) |",
  "| :--- | :----- | :------ | :------ |",
  '| <a href="https://vercel.com/banx-hogs-projects/banx-app-admin-cpmz"><sup><img src="https://vercel.com/api/www/avatar?projectId=prj_PuEs24VnxqY3EHcNRI5cmXdsmTVR&teamId=team_yEtP0TkZDDFcTqMfomnZwn75&s=32" width="16" height="16" align="middle" alt="" /></sup></a> [banx-app-admin-cpmz](https://vercel.com/banx-hogs-projects/banx-app-admin-cpmz) | ![Skipped](https://vercel.com/static/status/skipped.svg) [Skipped](https://vercel.com/dep-1)<br/>![Skipped](https://vercel.com/static/status/skipped.svg) [Skipped](https://vercel.com/dep-2) | | <relative-time datetime="2026-12-26T17:49:48.333Z">Dec 26, 2026 5:49pm UTC</relative-time> |',
  "",
  "</details>",
].join("\n");

test("renders Vercel bot comments without raw reference metadata, raw inline HTML, or stray image bangs", async () => {
  setSystemTime(new Date("2026-12-26T18:49:48.333Z"));
  await page.render(<SettingsProvider><GithubConversation entries={[commentEntry(VERCEL_COMMENT)]} /></SettingsProvider>);

  const text = page.one(".fork-github-text").textContent ?? "";
  expect(text).not.toContain("[vc]:");
  expect(text).not.toContain("zMhe8Y9Q1IVN4P");
  expect(text).not.toContain("<a ");
  expect(text).not.toContain("<sup");
  expect(text).not.toContain("<img");
  expect(text).not.toContain("api/www/avatar");
  expect(text).not.toContain("<br");
  expect(text).toContain("The latest updates on your projects.");

  const details = page.one<HTMLDetailsElement>(".fork-github-text details");
  expect(details.open).toBe(false);
  expect(details.querySelector("summary")?.textContent).toBe("5 Skipped Deployments");

  const cells = [...details.querySelectorAll("tbody td")];
  expect(cells).toHaveLength(4);
  const projectLinks = [...cells[0]!.querySelectorAll("a")];
  expect(projectLinks).toHaveLength(1);
  expect(projectLinks[0]!.getAttribute("href")).toBe("https://vercel.com/banx-hogs-projects/banx-app-admin-cpmz");
  expect(projectLinks[0]!.textContent?.trim()).toBe("banx-app-admin-cpmz");

  const deploymentLinks = [...cells[1]!.querySelectorAll("a")];
  expect(deploymentLinks.map((link) => link.getAttribute("href"))).toEqual([
    "https://vercel.com/dep-1",
    "https://vercel.com/dep-2",
  ]);
  expect(cells[1]!.textContent).not.toContain("!");
  expect(cells[1]!.textContent).toContain("\n");
  expect(cells[3]!.textContent).toBe(new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(-1, "hour"));
});

test("renders PR descriptions, review summaries, and thread replies with GitHub markdown and collapsible details", async () => {
  const pull: OpenGithubPull = {
    repository: "owner/repo",
    number: 42,
    title: "Improve PR rendering",
    url: "https://github.com/owner/repo/pull/42",
    branch: "fix/pr-markdown",
    author: "ricardo",
    draft: false,
    fork: false,
    updated_at: "2026-12-26T00:00:00.000Z",
    checks: "passing",
    review: "none",
    checkout: null,
  };
  const detail: GithubPullDetail = {
    repository: "owner/repo",
    number: 42,
    url: pull.url,
    title: pull.title,
    body: [
      "[meta]: #hidden-payload",
      "<!-- template comment -->",
      "Summary with <b>bold</b> and <code>inline</code>.",
      'Released at <local-time>5:49pm UTC</local-time> <g-emoji alias="rocket">🚀</g-emoji>.',
      "",
      "<details open>",
      "<summary><strong>Checklist</strong></summary>",
      "",
      "- [x] Verified on [docs][doc-ref]",
      "",
      "</details>",
      "",
      "[doc-ref]: https://example.com/docs",
    ].join("\n"),
    state: "open",
    draft: false,
    author: "ricardo",
    created_at: "2026-12-26T00:00:00.000Z",
    updated_at: "2026-12-26T00:00:00.000Z",
    head: "fix/pr-markdown",
    base: "main",
    fork: false,
    additions: 10,
    deletions: 2,
    changed_files: 1,
    commits: 1,
    checks: { passing: 1, failing: 0, pending: 0, skipped: 0 },
    check_list: [],
    merge: "clean",
    review: "none",
    reviewers: [],
    labels: [],
    head_sha: "a".repeat(40),
    viewer: "ricardo",
    can_write: true,
    merge_methods: ["squash"],
    conversation: [
      {
        kind: "review",
        author: "reviewer",
        at: "2026-12-26T00:05:00.000Z",
        state: "commented",
        body: "<!-- bot -->Looks <em>good</em> with `Array<string>` and Map<K, V>.",
        url: null,
        threads: [{
          path: "src/app.ts",
          line: 12,
          side: "new",
          resolved: false,
          outdated: false,
          hunk: "+const x = 1;",
          comments: [{
            author: "reviewer",
            at: "2026-12-26T00:05:00.000Z",
            body: 'See <a href="https://example.com/spec">the spec</a> and ![Screenshot](https://github.com/user-attachments/assets/abc-123).',
          }],
        }],
      },
    ],
    files: [{ path: "src/app.ts", additions: 10, deletions: 2, change: "modified" }],
  };

  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    value: async (url: string) => {
      if (url.startsWith("/api/fork/github/pull?")) return Response.json(detail);
      return Response.json({ files: [] });
    },
  });

  await page.render(<SettingsProvider>
    <GithubPullPage pull={pull} wide watching={false} actions={{ close() {}, openSibling() {}, refreshListing() {} }} onOpened={() => {}} />
  </SettingsProvider>);

  await actUntil(() => page.container.querySelector(".fork-github-body") !== null);
  const body = page.one(".fork-github-body");
  expect(body.textContent).not.toContain("[meta]:");
  expect(body.textContent).not.toContain("template comment");
  expect(body.textContent).not.toContain("<b>");
  expect(body.querySelector("strong")?.textContent).toBe("bold");
  expect(body.querySelector("code")?.textContent).toBe("inline");
  expect(body.textContent).toContain("Released at 5:49pm UTC 🚀.");
  const details = body.querySelector<HTMLDetailsElement>("details")!;
  expect(details).not.toBeNull();
  expect(details.open).toBe(true);
  expect(details.querySelector("summary strong")?.textContent).toBe("Checklist");
  const docLink = details.querySelector<HTMLAnchorElement>('a[href="https://example.com/docs"]');
  expect(docLink?.textContent).toBe("docs");

  const convTab = [...page.container.querySelectorAll("button")].find((btn) => btn.textContent?.startsWith("Conversation"))!;
  await act(async () => { convTab.click(); });
  const reviewBody = page.one(".fork-github-review-body");
  expect(reviewBody.textContent).not.toContain("<!-- bot -->");
  expect(reviewBody.querySelector("em")?.textContent).toBe("good");
  expect(reviewBody.textContent).toContain("Array<string>");
  expect(reviewBody.textContent).toContain("Map<K, V>");

  const specLink = reviewBody.querySelector<HTMLAnchorElement>('a[href="https://example.com/spec"]');
  expect(specLink?.textContent).toBe("the spec");
  const shotLink = reviewBody.querySelector<HTMLAnchorElement>('a[href="https://github.com/user-attachments/assets/abc-123"]');
  expect(shotLink?.textContent).toBe("Screenshot");
  expect(reviewBody.textContent).not.toContain("!Screenshot");
  expect(reviewBody.querySelector("img")).toBeNull();
});

test("renders HTML tables, standalone image links, strips unsafe HTML, and routes PR links in-app", async () => {
  const opened: string[] = [];
  setPullLinkOpener((repository, number) => opened.push(`${repository}#${number}`));

  const body = [
    "<table>",
    "<thead><tr><th>Package</th><th>Version</th></tr></thead>",
    '<tbody><tr><td><code>react</code></td><td><a href="https://npmjs.com/package/react">19.0</a></td></tr></tbody>',
    "</table>",
    "",
    '<img width="900" alt="Before fix" src="https://github.com/user-attachments/assets/before-1" />',
    '<img width="900" src="https://github.com/user-attachments/assets/no-alt" />',
    '<img width="16" height="16" src="https://vercel.com/tiny.png" alt="" />',
    "",
    '<a href="javascript:alert(1)">unsafe</a> <script>evil()</script> <style>.x{color:red}</style>',
    "Follow up to https://github.com/owner/repo/pull/99.",
  ].join("\n");

  await page.render(<SettingsProvider><GithubConversation entries={[commentEntry(body, "bot")]} /></SettingsProvider>);

  const root = page.one(".fork-github-text");
  const table = root.querySelector("table")!;
  expect(table).not.toBeNull();
  expect([...table.querySelectorAll("th")].map((th) => th.textContent)).toEqual(["Package", "Version"]);
  expect(table.querySelector("tbody code")?.textContent).toBe("react");
  expect(table.querySelector('tbody a[href="https://npmjs.com/package/react"]')?.textContent).toBe("19.0");

  expect(root.querySelector('a[href="https://github.com/user-attachments/assets/before-1"]')?.textContent).toBe("Before fix");
  expect(root.querySelector('a[href="https://github.com/user-attachments/assets/no-alt"]')?.textContent).toBe("Image");
  expect(root.querySelector('a[href="https://vercel.com/tiny.png"]')).toBeNull();
  expect(root.querySelector("img")).toBeNull();

  expect(root.querySelector('a[href^="javascript:"]')).toBeNull();
  expect(root.textContent).toContain("unsafe");
  expect(root.textContent).not.toContain("evil()");
  expect(root.textContent).not.toContain("color:red");

  const prLink = root.querySelector<HTMLAnchorElement>('a[href="https://github.com/owner/repo/pull/99"]')!;
  expect(prLink).not.toBeNull();
  await act(async () => { prLink.click(); });
  expect(opened).toEqual(["owner/repo#99"]);
});
