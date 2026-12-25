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
  const none = (): never => { throw new Error("The test runtime only reads panes"); };
  const runtime: Runtime = { kind: "herdr-core", read: async () => reading, state: none, screen: none, history: none, type: none, running: none, open: none, change: none, watched: none, seen: none };
  const local = { ...host, kept: [], run: () => undefined, others: () => [] };
  const remote = createNext(runtime, null, { ...local, muted: () => false });
  const newer = createNext(runtime, null, { ...local, others: () => [{ id: "far", name: "Other PC" }],
    ask: async (_, path, signal) => (await remote.fetch(new Request(`http://other${path}`), (end) => { signal.addEventListener("abort", end); return () => {}; }))!,
  });
  const change = async (pc?: string) => {
    const leave = new AbortController();
    cleanup.push(() => leave.abort());
    const response = await newer.fetch(new Request(`http://pc/v1/events${pc ? "?others" : ""}`), (end) => { leave.signal.addEventListener("abort", end); return () => {}; });
    const reader = response!.body!.getReader();
    return async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) throw new Error("The pane stream ended");
        for (const line of new TextDecoder().decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const event = JSON.parse(line.slice(6));
          if (event.pc !== pc) continue;
          const pane = (event.entities ?? event.put)?.find((entity: { kind: string }) => entity.kind === "pane");
          if (pane) return pane;
        }
      }
    };
  };
  const pane = await change(), far = await change("far");
  expect([host.muted("lead"), host.muted("lead", "far")]).toEqual([false, false]);
  expect(await pane()).toMatchObject({ quiet: true, paneMuted: false });
  expect(await far()).toMatchObject({ quiet: true, paneMuted: false });
  const mute = async (on: boolean, pc?: string) => {
    const response = await newer.fetch(new Request("http://pc/v1/mute", { method: "POST", body: JSON.stringify({ pane: "sub", on, pc }) }));
    expect(response?.status).toBe(204);
  };
  await mute(true);
  await mute(true, "far");
  for (const row of [await pane(), await far()]) {
    expect(row.quiet).toBeTrue();
    expect(row.paneMuted).toBeUndefined();
  }
  await mute(false);
  await mute(false, "far");
  expect(await pane()).toMatchObject({ quiet: true, paneMuted: false });
  expect(await far()).toMatchObject({ quiet: true, paneMuted: false });
  preferences.set({ settings: { muteSubAgents: false } });
  expect((await pane()).quiet).toBeUndefined();
});
