import { describe, expect, it } from "bun:test";
import { act } from "react";

import { FilePanelResizer } from "../../components/FilePanelResizer.tsx";
import { openPage } from "../../lib/page.fixture.ts";
import { clampWidth, storedWidth } from "../../lib/panelWidth.ts";
import { SettingsProvider } from "../../lib/settings.ts";
import { filesBrowserPanel } from "./filesBrowserPanel.ts";

describe("browser panel width", () => {
  it("keeps its narrower limits and storage separate from the preview", async () => {
    expect(clampWidth(filesBrowserPanel, 100)).toBe(220);
    expect(clampWidth(filesBrowserPanel, 1000)).toBe(600);
    expect(filesBrowserPanel.max(980, 300)).toBe(360);
    expect(filesBrowserPanel.max(980, 800)).toBe(0);
    const page = openPage();
    try {
      page.window.localStorage.setItem("ovis:files-browser-width", "270");
      page.window.localStorage.setItem("ovis:file-panel-width", "500");
      expect(storedWidth(filesBrowserPanel)).toBe(270);
    } finally { await page.close(); }
  });

  it("supports the same keyboard resizing and limits", async () => {
    const page = openPage();
    try {
      const sizes: (number | null)[] = [];
      Object.defineProperty(page.window, "innerWidth", { configurable: true, value: 1440 });
      await page.render(<SettingsProvider><div className="app-body">
        <aside className="sidebar" />
        <aside className="files-panel"><FilePanelResizer kind="browser" width={280} onResize={(width) => sizes.push(width)} /></aside>
      </div></SettingsProvider>);
      page.one(".sidebar").getBoundingClientRect = () => new DOMRect(0, 0, 300, 800);
      page.one(".files-panel").getBoundingClientRect = () => new DOMRect(1160, 0, 280, 800);
      const handle = page.one(".file-panel-resizer");
      for (const key of ["ArrowLeft", "Home", "End"]) {
        act(() => { handle.dispatchEvent(new page.window.KeyboardEvent("keydown", { key, bubbles: true }) as unknown as Event); });
      }
      expect(sizes).toEqual([296, 220, 600]);
    } finally { await page.close(); }
  });
});
