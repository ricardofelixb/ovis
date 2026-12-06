import assert from "node:assert/strict";
import { withDemoBrowser } from "./demo-browser.ts";
import { openSettingsPage } from "./settings-page.ts";
import { openSettings } from "./settings-pages-harness.ts";

await withDemoBrowser({ tempPrefix: "ovis-fork-theme-swipe-" }, async ({ newContext, baseUrl }) => {
  const context = await newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    for (const part of [".theme-card-art", ".theme-card-name"]) {
      await page.goto(baseUrl);
      await page.locator(".conn-live").waitFor({ state: "attached" });
      await openSettings(page);
      await openSettingsPage(page, "Appearance");
      const strip = page.locator(".theme-cards");
      await strip.scrollIntoViewIfNeeded();
      const before = await strip.evaluate(async (el, part) => {
        el.scrollLeft = 155;
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        const edge = el.getBoundingClientRect();
        for (const node of el.querySelectorAll(part)) {
          const box = node.getBoundingClientRect();
          const x = Math.round(box.left + box.width / 2), y = Math.round(box.top + box.height / 2);
          if (x - 121 <= edge.left || box.right >= edge.right || !node.contains(document.elementFromPoint(x, y))) continue;
          return { x, y, offset: el.scrollLeft };
        }
        throw new Error(`No visible ${part} with room for a swipe`);
      }, part);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: before.x, y: before.y }] });
      for (let step = 1; step <= 11; step += 1) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: before.x - step * 11, y: before.y }] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      const after = await strip.evaluate((el) => el.scrollLeft);
      assert.ok(after > before.offset + 50, `swiping from ${part} should scroll the theme strip, got ${before.offset} → ${after}`);
    }
  } finally {
    await context.close();
  }
});
console.log("PASS sideways swipes start on theme previews and names in the narrow settings sheet");
