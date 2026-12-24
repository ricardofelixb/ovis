import type { Machine } from "../../../../packages/protocol/machines.ts";
import type { HcMachine } from "../../herdr-core/machine-bridge.ts";


/**
 * The same computer can be on the roster through an address or the Ovis relay and through `hc machine add`.
 * Prefer its address or relay entry, which can serve files and chat history. Only compare whole hosts:
 * `lab.prod.example.com` is not `lab.dev.example.com`, and an IP address matches only itself. The host the
 * core reports can confirm a match, but cannot rule one out. Fall back to display names if either PC
 * lacks a full host, as relay PCs do. IDs belong to different registries and do not identify twins.
 */
export function hcTwin(hc: HcMachine, pcs: Iterable<Machine>): Machine | null {
  const target = hostOf(hc.target);
  const host = hc.host ? hostOf(hc.host) : "";
  for (const pc of pcs) {
    if (pc.kind !== "address" && pc.kind !== "relay") continue;
    const own = pc.kind === "address" && pc.address ? hostOf(pc.address) : "";
    if (own && (own === target || own === host)) return pc;
    if (fullHost(own) && fullHost(target)) continue;
    if (hc.name.trim() && pc.name.trim().toLowerCase() === hc.name.trim().toLowerCase()) return pc;
  }
  return null;
}

const fullHost = (host: string): boolean => host.includes(".") || host.includes(":");

/** one host as written: `ssh://user@Host:22`, `user@host.tailnet.ts.net.`, `host` → `host`; never shortened */
function hostOf(written: string): string {
  const bare = written.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/\/.*$/, "").replace(/^[^@]*@/, "")
    .replace(/^\[([^\]]+)\](?::\d+)?$/, "$1").replace(/^([^:]+):\d+$/, "$1").replace(/\.$/, "");
  return bare;
}
