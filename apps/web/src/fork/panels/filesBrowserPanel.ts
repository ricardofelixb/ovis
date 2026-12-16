import { filePanel, type PanelWidth } from "../../lib/panelWidth.ts";

export type FilePanelKind = "file" | "browser";

export const filesBrowserPanel: PanelWidth = {
  key: "ovis:files-browser-width",
  property: filePanel.property,
  direction: -1,
  min: 220,
  max: (viewport, occupied) => Math.max(0, Math.min(
    Math.max(220, Math.min(600, Math.floor(viewport * 0.6))),
    Math.floor(viewport - occupied - 320),
  )),
};

export function panelFor(kind: FilePanelKind): PanelWidth {
  if (kind === "browser") return filesBrowserPanel;
  return filePanel;
}

export function adjacentFileWidth(kind: FilePanelKind, panel: Element, viewport: number, sidebar: number): number {
  const body = panel.closest(".app-body");
  if (kind === "file") {
    const files = body?.querySelector(".files-panel");
    return files && files !== panel ? files.getBoundingClientRect().width : 0;
  }
  // Keep half the remaining room, up to 220px, for a separate preview.
  return body?.querySelector(".file-panel:not(.files-panel)")
    ? Math.min(220, Math.max(0, (viewport - sidebar - 320) / 2)) : 0;
}
