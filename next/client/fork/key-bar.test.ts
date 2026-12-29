import { expect, it } from "bun:test";

import { openPage } from "../../bridge/lib/page.fixture.ts";

it("keeps the legacy fork key bar while a fresh device starts on upstream's", async () => {
  const page = openPage();
  page.setGlobals({ localStorage: page.window.localStorage, matchMedia: page.window.matchMedia.bind(page.window) });
  try {
    const { barNow } = await import("../terminal/settings.ts");
    expect(barNow().keyBarItems).not.toContainEqual({ type: "modifier", modifier: "super" });
    page.window.localStorage.setItem("ovis:settings", JSON.stringify({ followOmarchy: true }));
    const { keyBarItems } = barNow();
    expect(keyBarItems).toContainEqual({ type: "modifier", modifier: "super" });
    expect(keyBarItems).toContainEqual({ type: "key", key: "ArrowLeft" });
  } finally {
    await page.close();
  }
});
