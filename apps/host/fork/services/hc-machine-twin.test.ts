import { describe, expect, it } from "bun:test";
import type { Machine } from "../../../../packages/protocol/machines.ts";
import type { HcMachine } from "../../herdr-core/machine-bridge.ts";
import { hcTwin } from "./hc-machine-twin.ts";

const hc = (name: string, target: string, host = name): HcMachine => ({ id: "abc", name, target, host, connected: true, why: null });
const address = (name: string, host: string): Machine => ({ id: "address-1", name, kind: "address", address: `https://${host}`, enabled: true, state: "connected", error: null, snapshot: null });
const relay = (name: string): Machine => ({ id: "relay-1", name, kind: "relay", relay: { server_id: "s", relay: "r" }, enabled: true, state: "connected", error: null, snapshot: null });

describe("hcTwin", () => {
  it("matches the same host however each side wrote it", () => {
    expect(hcTwin(hc("x", "ricardo@omarchy.tail1e211e.ts.net."), [address("Desk", "omarchy.tail1e211e.ts.net")])?.id).toBe("address-1");
    expect(hcTwin(hc("x", "omarchy"), [address("Desk", "Omarchy:2222")])?.id).toBe("address-1");
    expect(hcTwin(hc("x", "ssh://ricardo@mini.local:22"), [address("Desk", "mini.local")])?.id).toBe("address-1");
    expect(hcTwin(hc("x", "ssh://ricardo@[::1]:22"), [address("Desk", "[::1]:7317")])?.id).toBe("address-1");
  });

  it("matches the core's own host name when its destination is different", () => {
    expect(hcTwin(hc("mini", "mini-core", "mac-mini.local"), [address("Office", "mac-mini.local")])?.id).toBe("address-1");
    expect(hcTwin(hc("x", "10.0.0.9", "office.local"), [address("Office", "office.local")])?.id).toBe("address-1");
  });

  it("matches by display name only where no host tells them apart", () => {
    expect(hcTwin(hc("omarchybook", "laptop-core"), [address("OmarchyBook", "laptop-alias")])?.id).toBe("address-1");
    expect(hcTwin(hc("omarchybook", "omarchybook.tail1e211e.ts.net"), [address("OmarchyBook", "laptop-alias")])?.id).toBe("address-1");
    expect(hcTwin(hc("mac-mini", "mac-mini.local"), [relay("Mac-Mini")])?.id).toBe("relay-1");
  });

  it("keeps different computers apart, however alike their names", () => {
    expect(hcTwin(hc("prod", "lab.prod.example.com"), [address("dev", "lab.dev.example.com")])).toBeNull();
    expect(hcTwin(hc("lab", "lab.prod.example.com"), [address("lab", "lab.dev.example.com")])).toBeNull();
    expect(hcTwin(hc("lab", "100.64.0.5"), [address("lab", "100.64.0.6")])).toBeNull();
    expect(hcTwin(hc("lab", "ricardo@lab"), [address("Other", "elsewhere")])).toBeNull();
    expect(hcTwin(hc("lab", "lab"), [{ ...address("lab", "lab"), kind: "hc" }, { ...address("lab", "lab"), kind: "local" }])).toBeNull();
  });
});
