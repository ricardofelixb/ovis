import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, GitPullRequest, Notebook, type LucideIcon } from "lucide-react";

import { useT } from "../../lib/i18n.ts";
import { useSettings } from "../../lib/settings.ts";
import { usePhoneSheetBack } from "../../lib/sheetHistory.ts";
import { ForkGithubPane, GithubInbox, useHasOpenGithubPull, type ViewProps } from "../github/GithubInbox.tsx";
import { NotesInbox, NotesPane, useHasOpenNote } from "../notes/NotesInbox.tsx";
import { closePlace, setPlace, usePlace } from "./place.ts";
import "./Places.css";

function PlaceButton({ label, icon: Icon, onClick }: { label: string; icon: LucideIcon; onClick(this: void): void }) {
  return <button type="button" className="btn btn-ghost sidebar-footer-action fork-place-button" aria-label={label} title={label} onClick={onClick}><Icon aria-hidden="true" /></button>;
}

export function ForkPlaceButtons() {
  const { settings } = useSettings();
  const t = useT();
  // KEEP ON UPSTREAM SYNC: reads fork `pullRequests`, not upstream `showPullRequests`.
  return <>
    {settings.pullRequests && <PlaceButton label={t("Pull requests")} icon={GitPullRequest} onClick={() => setPlace("github")} />}
    {settings.notes && <PlaceButton label={t("Notes")} icon={Notebook} onClick={() => setPlace("notes")} />}
  </>;
}

/** Notes and Pull requests share the workspace drawer's list slot. */
export function ForkPlaceSection({ children, drawerOpen, onOpenItem, ...props }: ViewProps & { drawerOpen: boolean; onOpenItem?(this: void): void; children: ReactNode }) {
  const { settings } = useSettings();
  const place = usePlace();
  const hasOpenPull = useHasOpenGithubPull();
  const hasOpenNote = useHasOpenNote();
  const hasOpen = (place === "github" && hasOpenPull) || (place === "notes" && hasOpenNote);
  const t = useT();
  const current = (place === "github" && settings.pullRequests) || (place === "notes" && settings.notes);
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
  const back = props.wide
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
