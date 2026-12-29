import { Eye, EyeOff } from "lucide-react";
import { FORK_PANE_VIEW_PATH, HIDDEN_WORKSPACE_ID } from "../../../packages/protocol/fork/pane.ts";
import type { Pane, Workspace } from "../../protocol/v1.ts";
import { go } from "../go.ts";
import type { Choice } from "../more.tsx";
import { TOOL } from "../parts.tsx";
import type { PcView } from "../pc.ts";
import { isOn, pcOf, todays } from "../pcs.ts";
import { oldName } from "../remember.ts";
import { fetch, HOME } from "../way.ts";

export const visibleWorkspace = ({ id }: Workspace): boolean => id !== HIDDEN_WORKSPACE_ID;

export function HiddenSwitch({ open, change }: { open: boolean; change: () => void }) {
  return <button className={`${TOOL} ${open ? "text-strong" : "text-dim"}`} type="button" aria-label="Hidden agents" title="Hidden agents" aria-pressed={open} onClick={change}><EyeOff size={16} /></button>;
}

export function hideChoice(pc: PcView, pane: Pane, selected: boolean, failed: (message: string) => void): Choice[] {
  if (!pane.agent || pc.watch || !isOn(pc) || pcOf(pc)?.runtime !== "herdr-core") return [];
  const hidden = pane.ovis_hidden === true;
  return [{ id: "ovis-hide", icon: hidden ? Eye : EyeOff, label: hidden ? "Unhide agent" : "Hide agent", act: () => {
    void fetch(FORK_PANE_VIEW_PATH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ machine_id: oldName(pc.address), pane_id: todays(pane), hidden: !hidden }) }).then(async (response) => {
      if (!response.ok) throw new Error((await response.json() as { error?: { message?: string } }).error?.message ?? "This agent could not be moved.");
      if (selected && !hidden) go(`${HOME}/`);
    }).catch((error: unknown) => failed(error instanceof Error ? error.message : "This agent could not be moved."));
  } }];
}
