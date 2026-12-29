import { ArrowLeft, Monitor } from "lucide-react";
import { useEffect, useState } from "react";
import type { PcView } from "../pc.ts";
import { isOn, ownOf } from "../pcs.ts";
import { TOOL } from "../parts.tsx";
import { oldName } from "../remember.ts";
import { fields, saved } from "../settings.ts";
import { fetch, HOME, isRelayed, SERVED } from "../way.ts";
import { useDeviceChoices } from "./device-choices.ts";

export function DesktopLink({ pc }: { pc: PcView }) {
  const { computerView } = useDeviceChoices();
  return computerView && SERVED && !pc.watch && isOn(pc) && !isRelayed(pc.address) && <a className={`${TOOL} text-dim`} aria-label="Computer" title="Computer" href={`${HOME}${pc.address}/computer`}><Monitor size={16} /></a>;
}

type Screen = { src: string } | { error: string };
const FAILED = "This PC's desktop can't be shown.";

function Viewer({ pc }: { pc: PcView }) {
  const [screen, drawn] = useState<Screen>();
  useEffect(() => {
    const waiting = new AbortController();
    void fetch("/api/screen", { method: "POST", signal: waiting.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ machine_id: oldName(pc.address) }) })
      .then(async (response) => {
        const body = await response.json() as { path?: string; url?: string; error?: { message?: string } };
        const src = response.ok ? body.url ?? body.path : undefined;
        if (!waiting.signal.aborted) drawn(src ? { src } : { error: body.error?.message ?? FAILED });
      })
      .catch(() => { if (!waiting.signal.aborted) drawn({ error: FAILED }); });
    return () => waiting.abort();
  }, [pc.address]);
  return screen && "src" in screen ? <iframe className="min-h-0 w-full flex-1 border-0" src={screen.src} title={`${pc.name}'s desktop`} allow="fullscreen; clipboard-read; clipboard-write" allowFullScreen />
    : <p className="m-auto px-4 text-dim" role={screen ? "alert" : "status"}>{screen?.error ?? "Connecting…"}</p>;
}

/** The route alone: the keeper draws over it, so leaving for a moment does not drop the connection. */
export function Desktop() {
  return <main className="pane h-full bg-panel" />;
}

/** Minutes the view stays connected out of sight. A choice an older Computer view saved for this PC still counts. */
export function keepMinutes(machineId: string): number {
  const value = fields(saved(`ovis:computer:${encodeURIComponent(machineId)}`))["keep"];
  return typeof value === "string" && ["0", "2", "5", "10"].includes(value) ? Number(value) : 2;
}

export function DesktopKeeper({ pcs, address }: { pcs: readonly PcView[]; /** Of the PC whose desktop is looked at; null: none. */ address: string | null }) {
  const { computerView } = useDeviceChoices(), [kept, setKept] = useState<string | null>(null);
  if (address !== null && kept !== address) setKept(address);
  useEffect(() => {
    if (address !== null || kept === null) return;
    const timer = setTimeout(() => setKept(null), keepMinutes(oldName(kept)) * 60_000);
    return () => clearTimeout(timer);
  }, [address, kept]);
  const at = address ?? kept, pc = pcs.find((one) => one.address === at);
  if (at === null || (address === null && !computerView)) return null;
  const may = computerView && SERVED && pc && !pc.watch && !ownOf(pcs).watch && isOn(pc) && !isRelayed(pc.address);
  return <div hidden={address === null} className="absolute inset-0 z-10"><div className="flex h-full min-h-0 flex-col bg-panel">
    <header className="flex items-center gap-2 border-b border-hair px-2 pt-safe sm:hidden"><a href={`${HOME}/`} className={TOOL} aria-label="Back"><ArrowLeft size={18} /></a><span>Computer</span></header>
    {may ? <Viewer key={pc.address} pc={pc} /> : <p className="m-auto px-4 text-dim">{FAILED}</p>}
  </div></div>;
}
