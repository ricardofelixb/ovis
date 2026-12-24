import { afterEach, expect, it, spyOn } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as next from "../../herdr-core/next.ts";
import { createServer } from "../../index.ts";

const cleanup: (() => unknown)[] = [];
afterEach(async () => { for (const close of cleanup.splice(0).reverse()) await close(); });

it("keeps the alerts of the new screens quiet for sub-agents, as the push alerts are", () => {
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

  expect([host.muted("lead"), host.muted("sub"), host.muted("lead", "far"), host.muted("sub", "far")]).toEqual([false, true, false, true]);
  preferences.set({ settings: { muteSubAgents: false } });
  expect(host.muted("sub")).toBe(false);
});
