import type { Pane } from "../../protocol/v1.ts";

/** An inherited mute quiets alerts without changing the pane's saved mute. */
export type PaneMute = boolean | "inherited";

export const muteFields = (mute: PaneMute): Pick<Pane, "quiet" | "paneMuted"> => ({
  quiet: mute ? true : undefined,
  paneMuted: mute === "inherited" ? false : undefined,
});
