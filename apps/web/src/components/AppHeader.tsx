import type { ReactNode } from "react";
import { useT } from "../lib/i18n.ts";
import { connectionWord, type HeaderConnection } from "../lib/headerConnection.ts";
import { useAnnouncedText } from "../lib/useAnnouncedText.ts";
import logoDark from "../assets/brand/logo-dark.png";
import logoLight from "../assets/brand/logo-light.png";

export function HeaderNote({ note }: { note: string | null }) {
  const shown = useAnnouncedText(note);
  return (
    <div className={shown === null ? "visually-hidden" : "context"}>
      <span className={shown === null ? undefined : "pill header-note"} role="status" style={{ minWidth: 0 }}>
        <span className="header-note-text">{shown}</span>
      </span>
    </div>
  );
}

export function ConnectingNote() {
  const t = useT();
  const shown = useAnnouncedText(t("Connecting…"));
  return <p className={shown === null ? "visually-hidden" : "tree-state"} role="status">{shown}</p>;
}

export function ConnectionChip({ connected, word, title, quiet }: { connected: boolean; word: string; title: string | undefined; quiet: boolean }) {
  const shown = useAnnouncedText(word);
  return (
    <span className={`conn ${connected ? "conn-live" : "conn-reconnecting"}${quiet ? " conn-quiet" : ""}`} role="status" title={title}>
      <span className="conn-dot" aria-hidden="true" />
      <span className="conn-text">{shown}</span>
    </span>
  );
}

export function SidebarBrand({ dark }: { dark: boolean }) {
  return (
    <div className="brand sidebar-brand">
      <img src={dark ? logoDark : logoLight} alt="Ovis" width="68" height="24" />
    </div>
  );
}

/** a phone's header over its open drawer: the PC and workspace the list is on, not the pane's agent and name */
export function DrawerHeadTitle({ machine, workspace, connection, watching, pcSwitch }: { machine: string; workspace: string; connection: HeaderConnection; watching: boolean; pcSwitch: (name: string, className: string) => ReactNode }) {
  const t = useT();
  return (
    <div className={`context drawer-head-title${connection === null ? "" : " has-connection"}`} title={`${machine} › ${workspace}`}>
      <div className="context-title">{pcSwitch(machine, "context-title-text")}</div>
      <div className={`context-sub${connection === null ? "" : ` context-connection is-${connection}`}`}>
        {watching && <><span className="context-watch">{t("View only")}</span><span className="context-sep" aria-hidden="true">·</span></>}
        <span>{connection === null ? workspace : connectionWord(connection, t)}</span>
      </div>
    </div>
  );
}

export function Brand() {
  return (
    <h1 className="brand">
      <img src="/icons/icon-192.png?v=sheep2" alt="" width="22" height="22" className="brand-mark" />
      <span className="brand-name">
        Ovis
      </span>
    </h1>
  );
}
