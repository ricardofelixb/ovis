import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { helperAlertsMuted } from "../../../../packages/protocol/fork/alerts.ts";
import type { AgentStatus, HerdrPane } from "../../../../packages/protocol/protocol.ts";
import { createPushService } from "../../services/notify/push.ts";
import { startFakePushService, type FakePushService } from "../../services/notify/push.fake.ts";
import { forkAlertPanes, watchAlertPanes } from "./alert-panes.ts";

function pane(paneId: string, status: AgentStatus, extra: Partial<HerdrPane> = {}): HerdrPane {
  return {
    pane_id: paneId,
    agent_status: status,
    agent: "pi",
    terminal_title: paneId,
    focused: false,
    revision: 0,
    tab_id: "t1",
    terminal_id: `term_${paneId}`,
    workspace_id: "w1",
    ...extra,
  };
}

describe("forkAlertPanes", () => {
  it("tracks parent_pane_id across seed, moved, and clear", () => {
    const panes = forkAlertPanes();
    panes.seed([
      pane("p1", "working"),
      pane("p2", "working", { parent_pane_id: "p1" }),
      pane("p3", "working", { parent_pane_id: "p2" }),
    ], "local");

    expect(panes.pane("local", "p1")?.parent_pane_id).toBeUndefined();
    expect(panes.pane("local", "p2")?.parent_pane_id).toBe("p1");

    // moving a sub-agent keeps its parent_pane_id and updates its own children
    panes.moved("local", "p2", "p2b", "w2");
    expect(panes.pane("local", "p2")).toBeUndefined();
    expect(panes.pane("local", "p2b")?.parent_pane_id).toBe("p1");
    expect(panes.pane("local", "p3")?.parent_pane_id).toBe("p2b");

    panes.clear("local");
    expect(panes.pane("local", "p2b")).toBeUndefined();
  });
});

describe("muteSubAgents push integration", () => {
  let stateDir: string;
  let fake: FakePushService;

  beforeEach(async () => {
    stateDir = mkdtempSync(join(tmpdir(), "ovis-fork-mute-"));
    fake = await startFakePushService();
  });

  afterEach(async () => {
    await fake.stop();
    rmSync(stateDir, { recursive: true, force: true });
  });

  it("silences blocked, done, failed, ended, and moved alerts for parent_pane_id panes when enabled", async () => {
    let muteSubAgents = true;
    const alertPanes = forkAlertPanes();
    const push = watchAlertPanes(alertPanes, createPushService({
      loopbackHttp: true,
      stateDir,
      timing: { short: 0, long: 0, longTurn: 0 },
      muted: (machineId, paneId) => helperAlertsMuted(muteSubAgents, alertPanes.pane(machineId, paneId)),
    }));
    push.subscribe(fake.subscription, { input: true, done: "always", error: true });

    push.seed([
      pane("lead", "working"),
      pane("sub", "working", { parent_pane_id: "lead" }),
    ], "local");

    // sub-agent stays quiet for question, finish, error, move, and exit
    await push.onStatus("sub", "blocked", "local");
    await push.onStatus("sub", "done", "local");
    await push.onFailed("sub", "local");
    push.moved("sub", "sub2", "working", "local", "w2");
    await push.onStatus("sub2", "blocked", "local");
    await push.onEnded("sub2", "local");
    await push.settled();
    expect(fake.received).toHaveLength(0);

    // parent still alerts
    await push.onStatus("lead", "done", "local");
    await push.settled();
    expect(fake.received).toHaveLength(1);

    // turning muteSubAgents off allows the sub-agent to alert again
    muteSubAgents = false;
    push.seed([
      pane("lead", "idle"),
      pane("sub3", "working", { parent_pane_id: "lead" }),
    ], "local");
    await push.onStatus("sub3", "blocked", "local");
    await push.settled();
    expect(fake.received).toHaveLength(2);
  });
});
