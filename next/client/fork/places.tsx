import { GitPullRequest, NotebookPen } from "lucide-react";
import { TOOL } from "../parts.tsx";
import type { PcView } from "../pc.ts";
import { isOn } from "../pcs.ts";
import { HOME, SERVED } from "../way.ts";
import { DesktopLink } from "./desktop.tsx";
import { useDeviceChoices } from "./device-choices.ts";

/** The fork's screens, where this device has them on. Notes and pull requests are those of this PC. */
export function PlaceLinks({ pc, own }: { pc: PcView; own: PcView }) {
  const { notes, pullRequests } = useDeviceChoices(), served = SERVED && isOn(own);
  return <>
    <DesktopLink pc={pc} />
    {notes && served && <a className={`${TOOL} text-dim`} aria-label="Notes" title="Notes" href={`${HOME}/notes`}><NotebookPen size={16} /></a>}
    {pullRequests && served && <a className={`${TOOL} text-dim`} aria-label="Pull requests" title="Pull requests" href={`${HOME}/github`}><GitPullRequest size={16} /></a>}
  </>;
}
