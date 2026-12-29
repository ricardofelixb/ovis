import { type ComponentType, lazy, Suspense } from "react";
import type { ScreenProps } from "../main.tsx";

/** Loaded when opened, to keep the editor and the pull request views out of the first load. */
function onDemand(load: () => Promise<ComponentType<ScreenProps>>): ComponentType<ScreenProps> {
  const Screen = lazy(async () => ({ default: await load() }));
  return (props) => <Suspense fallback={null}><Screen {...props} /></Suspense>;
}

export const NotesScreen = onDemand(async () => (await import("./notes/NotesInbox.tsx")).NotesScreen);
export const GithubScreen = onDemand(async () => (await import("./github/GithubScreen.tsx")).GithubScreen);
