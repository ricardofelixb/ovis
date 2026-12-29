import { expect, it } from "bun:test";
import { readFileSync } from "node:fs";

const sheet = readFileSync(new URL("./github/GithubInbox.css", import.meta.url), "utf8");

it("lays the open pull request beside the list instead of over it", () => {
  expect(sheet).not.toMatch(/position:\s*absolute[^}]*inset:\s*0/);
  expect(sheet).not.toMatch(/\.(app|pane-split|app-header)\b/);
});
