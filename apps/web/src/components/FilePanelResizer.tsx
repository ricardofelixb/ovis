import { useT } from "../lib/i18n.ts";
import { adjacentFileWidth, panelFor, type FilePanelKind } from "../fork/panels/filesBrowserPanel.ts";
import { usePanelResize, type ResizerProps } from "../lib/usePanelResize.ts";
import "./FilePanelResizer.css";

export function FilePanelResizer({ kind = "file", ...props }: ResizerProps & { kind?: FilePanelKind }) {
  const t = useT();
  const { dragging, handle } = usePanelResize(panelFor(kind), props, (panel, viewport, sidebar) => adjacentFileWidth(kind, panel, viewport, sidebar));

  return (
    <div
      {...handle}
      className={`file-panel-resizer${dragging ? " is-dragging" : ""}`}
      aria-label={t("Resize file panel")}
      title={t("Drag to resize · double-click to reset")}
    />
  );
}
