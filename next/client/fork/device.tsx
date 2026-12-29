import { BellOff, FoldHorizontal, Ellipsis, GitPullRequest, Palette, Sparkles, Monitor, Notebook, Square } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { PcView } from "../pc.ts";
import { Card, SwitchRow } from "../settings-parts.tsx";
import { set, settingsVersion, subscribeSettings } from "../settings.ts";
import { sharedValue } from "../settings-sync.ts";
import { keepFork, useDeviceChoices } from "./device-choices.ts";

export function ForkAppearance() {
  const { squareCorners, hideBrand, computerView, notes, pullRequests, foldSubAgents, replyAnimation, followOmarchy, moreViewToggle } = useDeviceChoices();
  return <Card group="fork-appearance" title="Fork">
    <SwitchRow icon={Palette} label="Follow Omarchy theme" checked={followOmarchy} onChange={(on) => keepFork("followOmarchy", on)} />
    <SwitchRow icon={Square} label="Square corners" checked={squareCorners} onChange={(on) => keepFork("squareCorners", on)} />
    <SwitchRow icon={FoldHorizontal} label="Fold sub-agents" checked={foldSubAgents} onChange={(on) => keepFork("foldSubAgents", on)} />
    <SwitchRow icon={Sparkles} label="Animate reply words" checked={replyAnimation === "word"} onChange={(on) => keepFork("replyAnimation", on ? "word" : "paragraph")} />
    <SwitchRow icon={Ellipsis} label="View toggle in More" checked={moreViewToggle} onChange={(on) => keepFork("moreViewToggle", on)} />
    <SwitchRow label="Hide logo" checked={hideBrand} onChange={(on) => keepFork("hideBrand", on)} />
    <SwitchRow icon={Monitor} label="Computer view" checked={computerView} onChange={(on) => keepFork("computerView", on)} />
    <SwitchRow icon={Notebook} label="Notes" checked={notes} onChange={(on) => keepFork("notes", on)} />
    <SwitchRow icon={GitPullRequest} label="GitHub pull requests" checked={pullRequests} onChange={(on) => keepFork("pullRequests", on)} />
  </Card>;
}

export function ForkAlerts({ own }: { own: PcView }) {
  useSyncExternalStore(subscribeSettings, settingsVersion);
  return <SwitchRow icon={BellOff} label="Mute sub-agents" help="Mute all alerts from sub-agents on this PC." usual checked={sharedValue("muteSubAgents") !== false} disabled={own.watch} onChange={(on) => set("muteSubAgents", on, own)} />;
}
