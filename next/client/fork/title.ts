import { useEffect, useRef, useState } from "react";
import type { PcView } from "../pc.ts";
import { getJson } from "./http.ts";

/** Hosts of the PCs reached at an address of their own, by id: a relayed one shows none. */
function useHosts(wanted: boolean): ReadonlyMap<string, string> {
  const [hosts, setHosts] = useState<ReadonlyMap<string, string>>(() => new Map());
  useEffect(() => {
    if (!wanted) return;
    void getJson<{ machines: { id: string; address?: string }[] }>("/api/machines").then(({ machines }) =>
      setHosts(new Map(machines.flatMap(({ id, address }) => address ? [[id, new URL(address).hostname] as const] : [])))).catch(() => {});
  }, [wanted]);
  return hosts;
}

/** Upstream's title with what desktop scripts read: `[host pane]`, and `Screen · ` which passes the keyboard through. */
export function useForkTitle(needs: number, title: string, pc: PcView | undefined, pane: string | undefined, desktop: PcView | undefined): void {
  const last = useRef<{ pc: PcView; pane: string } | null>(null);
  const hosts = useHosts(Boolean((pc ?? desktop)?.id));
  useEffect(() => {
    if (pc && pane !== undefined) last.current = { pc, pane };
    const shown = pc && pane !== undefined ? { pc, pane } : desktop ? last.current : null;
    const host = shown && (shown.pc.id === null ? shown.pc.name : hosts.get(shown.pc.id));
    const suffix = shown && host ? ` [${host} ${shown.pane}]` : "";
    document.title = `${desktop ? "Screen · " : ""}${needs > 0 ? `(${needs}) ` : ""}${desktop ? `${desktop.name} · ` : title ? `${title} · ` : ""}Ovis${suffix}`;
  }, [needs, title, pc, pane, desktop, hosts]);
}
