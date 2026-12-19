import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

import { useT } from "../../lib/i18n.ts";
import { useSettings } from "../../lib/settings.ts";
import { usePhoneSheetBack } from "../../lib/sheetHistory.ts";
import { ForkGithubPane, GithubInbox, useHasOpenGithubPull, type ViewProps } from "../github/GithubInbox.tsx";
import { NotesInbox, NotesPane, useHasOpenNote } from "../notes/NotesInbox.tsx";
import { closePlace, usePlace } from "./place.ts";

/** Notes and Pull requests share the workspace drawer's list slot. */
export function ForkPlaceSection({ children, drawerOpen, onOpenItem, ...props }: ViewProps & { drawerOpen: boolean; onOpenItem?(this: void): void; children: ReactNode }) {
  const { settings } = useSettings();
  const place = usePlace();
  const hasOpenPull = useHasOpenGithubPull();
  const hasOpenNote = useHasOpenNote();
  const hasOpen = (place === "github" && hasOpenPull) || (place === "notes" && hasOpenNote);
  const t = useT();
  const current = (place === "github" && settings.showPullRequests) || (place === "notes" && settings.notes);
  const shown = current && (props.wide || drawerOpen);
  usePhoneSheetBack(closePlace, shown && !props.wide, true, true);
  const wasDrawerOpen = useRef(drawerOpen);
  const wasWide = useRef(props.wide);
  useEffect(() => {
    const closedDrawer = wasDrawerOpen.current && !drawerOpen;
    const leftWide = wasWide.current && !props.wide;
    wasDrawerOpen.current = drawerOpen;
    wasWide.current = props.wide;
    if (!props.wide && !drawerOpen && !hasOpen && (closedDrawer || leftWide)) closePlace();
  }, [props.wide, drawerOpen, hasOpen]);
  const back = props.wide && settings.navigation !== "rail"
    ? <button type="button" className="icon-button inbox-round fork-place-button" aria-label={t("Workspace list")} title={t("Workspace list")} onClick={closePlace}><ArrowLeft aria-hidden="true" /></button>
    : undefined;
  const openItem = props.wide ? undefined : onOpenItem;
  if (shown) return <div className="fork-github-slot">
    {place === "github" ? <GithubInbox {...props} back={back} onOpenItem={openItem} /> : <NotesInbox wide={props.wide} watching={props.watching} back={back} onOpenItem={openItem} />}
  </div>;
  return children;
}

/** The page beside the wide list, or an open pull request / note fullscreen on narrow screens. */
export function ForkPlacePane(props: ViewProps & { onOpenList(this: void): void }) {
  return <>
    <ForkGithubPane {...props} />
    <NotesPane wide={props.wide} watching={props.watching} onOpenList={props.onOpenList} />
  </>;
}
