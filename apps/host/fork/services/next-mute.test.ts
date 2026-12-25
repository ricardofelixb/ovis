import { afterEach, expect, it, spyOn } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createNext } from "../../../../next/server/index.ts";
import type { Reading, Runtime } from "../../../../next/server/runtime.ts";
import * as next from "../../herdr-core/next.ts";
import { createServer } from "../../index.ts";

const cleanup: (() => unknown)[] = [];
afterEach(async () => { for (const close of cleanup.splice(0).reverse()) await close(); });

it("keeps helper alerts quiet without changing what the pane mute menu toggles", async () => {
  const stateDir = mkdtempSync(join(tmpdir(), "ovis-next-mute-"));
  cleanup.push(() => rmSync(stateDir, { recursive: true, force: true }));
  const nextOvis = spyOn(next, "nextOvis");
  cleanup.push(() => nextOvis.mockRestore());
  const app = createServer({ port: 0, hostname: "127.0.0.1", stateDir, token: "", sidecar: false, registerBridge: false, tailscaleOwner: null, accountService: { url: "off" } });
  cleanup.push(() => app.stop());
  const { core, preferences } = app.context.services;
  const host = nextOvis.mock.calls[0]![1]!;
  const row = { agent: "pi", agent_status: "working" as const, focused: false, revision: 0, tab_id: "t", workspace_id: "w" };
  const panes = [{ ...row, pane_id: "lead", terminal_id: "lead" }, { ...row, pane_id: "sub", terminal_id: "sub", parent_pane_id: "lead" }];
  core.push.seed(panes);
  core.push.seed(panes, "far");

  const reading: Reading = {
    version: "1", workspaces: [{ kind: "workspace", id: "w", name: "work", panes: ["sub"], tabs: ["t"] }],
    tabs: [{ kind: "tab", id: "t", name: null, shape: { pane: "sub" }, alone: null }],
    panes: [{ kind: "pane", id: "sub", agent: { id: "pi", name: "Pi" }, status: "working", given: null, titled: "Helper", terminal: "sub", folder: stateDir }],
    marks: new Map([["sub", "1"]]),
  };
  const newer = createNext({ kind: "core", read: async () => reading } as Runtime, null, { ...host, kept: [], run: () => undefined });
  const pane = async () => {
    const leave = new AbortController();
    try {
      const response = await newer.fetch(new Request("http://pc/v1/events"), (end) => { leave.signal.addEventListener("abort", end); return () => {}; });
      const { value } = await response!.body!.getReader().read();
      const line = new TextDecoder().decode(value).split("\n").find((one) => one.startsWith("data: "))!;
      const event = JSON.parse(line.slice(6));
      return event.entities.find((entity: { kind: string }) => entity.kind === "pane");
    } finally { leave.abort(); }
  };
  expect([host.muted("lead"), host.muted("lead", "far")]).toEqual([false, false]);
  expect(await pane()).toMatchObject({ quiet: true, paneMuted: false });
  host.mute("sub", true);
  expect(await pane()).toMatchObject({ quiet: true });
  expect((await pane()).paneMuted).toBeUndefined();
  host.mute("sub", false);
  expect(await pane()).toMatchObject({ quiet: true, paneMuted: false });
  preferences.set({ settings: { muteSubAgents: false } });
  expect((await pane()).quiet).toBeUndefined();
});
