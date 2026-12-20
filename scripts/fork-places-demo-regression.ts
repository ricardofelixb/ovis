/** Pull requests and Notes from the workspace drawer and sidebar footer over the demo, never a live session. */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright-core";
import panes from "../apps/web/site/demo/fixtures/panes.json";
import { withDemoBrowser, type DemoBrowserSession } from "./demo-browser.ts";
import { serveDemo } from "./demo-server.ts";

// Simulate a top inset to check where the list begins when the workspace header disappears.
const SAFE_TOP = 28;
const shots = process.env["QA_SHOTS"];
if (shots) mkdirSync(shots, { recursive: true });

async function open({ newContext, baseUrl }: DemoBrowserSession, viewport: { width: number; height: number }, theme: "dark" | "light", run: (page: Page) => Promise<void>): Promise<void> {
  const context = await newContext({ viewport, isMobile: true, hasTouch: true });
  try {
    await context.addInitScript((theme) => {
      localStorage.setItem("ovis:settings", JSON.stringify({ language: "en", alertsOn: false, theme, showPullRequests: true }));
      localStorage.setItem("ovis:fork-settings", JSON.stringify({ notes: true }));
    }, theme);
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${baseUrl}?pane=${encodeURIComponent(panes.api)}`);
    await run(page);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}

await withDemoBrowser({
  tempPrefix: "ovis-fork-places-demo-",
  serve(app) {
    for (const file of readdirSync(app, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".css"))) {
      const path = join(app, file);
      writeFileSync(path, readFileSync(path, "utf8").replace(/env\(safe-area-inset-top(?:,\s*0(?:px)?)?\)/g, `${SAFE_TOP}px`));
    }
    return serveDemo(app);
  },
}, async (session) => {
  for (const theme of ["dark", "light"] as const) {
    await open(session, { width: 390, height: 844 }, theme, async (page) => {
      await page.getByRole("button", { name: "Open workspace list", exact: true }).click();
      const drawer = page.locator("#workspace-drawer.is-open");
      await drawer.waitFor();
      await drawer.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
      if (shots) await page.screenshot({ path: join(shots, `places-phone-drawer-${theme}.png`) });
      const footer = drawer.locator(".sidebar-footer-row");
      assert.deepEqual(await footer.locator("button").evaluateAll((buttons) => buttons.slice(0, 3).map((button) => button.getAttribute("aria-label"))), ["Settings", "Pull requests", "Notes"]);
      for (const name of ["Notes", "Pull requests"]) {
        await footer.getByRole("button", { name, exact: true }).click();
        const place = drawer.getByRole("region", { name, exact: true });
        await place.waitFor();
        assert.equal(await page.locator("#drawer-toggle").isVisible(), false);
        assert.ok(await place.getByRole("searchbox").isVisible());
        if (name === "Notes") await place.getByRole("button", { name: "Back", exact: true }).click();
        else await page.goBack();
        await drawer.locator(".machine-group").first().waitFor();
        assert.ok(await page.locator("#drawer-toggle").isVisible());
      }
      await page.goBack();
      await drawer.waitFor({ state: "hidden" });
    });
    console.log(`PASS ${theme}: Notes and Pull requests open from the phone drawer and Back returns to workspaces first`);
  }

  await open(session, { width: 1280, height: 900 }, "dark", async (page) => {
    const header = page.locator(".app-header");
    const chrome = header.locator(".new-workspace-button, .sidebar-toggle, .header-tabs");
    const footer = page.locator("#workspace-drawer .sidebar-footer-row");
    for (const name of ["Notes", "Pull requests"]) {
      assert.equal(await chrome.locator("visible=true").count(), 3);
      const headerHeight = (await header.boundingBox())!.height;
      await footer.getByRole("button", { name, exact: true }).click();
      const place = page.getByRole("region", { name, exact: true });
      await place.waitFor();
      assert.equal(await chrome.locator("visible=true").count(), 0, `${name} hides workspace chrome`);
      assert.equal((await page.locator(".fork-github-slot").boundingBox())!.y, SAFE_TOP, `${name} uses the freed space`);
      const label = `Search ${name.toLowerCase()}`;
      const search = place.getByRole("searchbox", { name: label, exact: true });
      assert.equal(await place.getByRole("button", { name: label, exact: true }).count(), 0);
      const first = place.locator(".fork-github-summary").first();
      await first.waitFor();
      await search.fill("no matching entry");
      await first.waitFor({ state: "hidden" });
      await search.clear();
      if (name === "Notes") assert.ok(await place.getByRole("button", { name: "New note" }).isVisible());
      await first.click();
      await page.locator(name === "Notes" ? ".fork-note-editor .ProseMirror" : ".fork-github-pull-meta").waitFor();
      if (shots) await page.screenshot({ path: join(shots, `places-${name === "Notes" ? "notes" : "pull-requests"}.png`) });
      await page.evaluate(() => { document.documentElement.dataset.windowControls = ""; });
      assert.equal((await header.boundingBox())!.height, headerHeight, "the window controls keep their title bar");
      assert.equal(await chrome.locator("visible=true").count(), 0);
      await page.evaluate(() => { delete document.documentElement.dataset.windowControls; });
      await page.getByRole("button", { name: "Workspace list", exact: true }).click();
      assert.equal(await chrome.locator("visible=true").count(), 3, "the workspace chrome returns");
    }
  });
  console.log("PASS wide Notes and Pull requests use the header space without losing their own controls");
});
