import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { act, createElement, useRef } from "react";

import type { HerdrPane, ServerMessage } from "../../../../../packages/protocol/protocol.ts";
import { DEFAULT_ALERTS, type AlertPrefs } from "../../../../../packages/protocol/notify-policy.ts";
import type { Machine } from "../../../../../packages/protocol/machines.ts";
import { onDroplet, type QueuedDroplet } from "../../lib/droplet.ts";
import type { NotificationTarget } from "../../../../../next/bridge/lib/notificationTarget.ts";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { DEFAULT_SETTINGS, type Settings } from "../../lib/settings-model.ts";
import { useAlertSignals } from "../../lib/useAlertSignals.ts";

let page: Page;
let cards: QueuedDroplet[];
let stopCards: () => void;
let clock = Date.now();

beforeEach(() => {
  page = openPage();
  jest.useFakeTimers({ now: clock += 60_000 });
  cards = [];
  stopCards = onDroplet((card) => { cards.push(card); });
  const { document } = page.window;
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  Object.defineProperty(document, "hasFocus", { configurable: true, value: () => true });
});

afterEach(async () => {
  stopCards();
  jest.useRealTimers();
  await page.close();
});

function makeMachine(panes: HerdrPane[]): Machine {
  return {
    id: "local",
    name: "Desk",
    kind: "local",
    state: "connected",
    snapshot: { workspaces: [], tabs: [], panes },
  } as unknown as Machine;
}

function makePane(paneId: string, status: HerdrPane["agent_status"], extra: Partial<HerdrPane> = {}): HerdrPane {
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

async function mountSignals(muteSubAgents: boolean) {
  let api!: ReturnType<typeof useAlertSignals>;
  const settings: Settings = { ...DEFAULT_SETTINGS, muteSubAgents, alertSound: false };
  const alerts: AlertPrefs = { ...DEFAULT_ALERTS, done: "always", error: true };
  let machines: Machine[] = [];
  const take = { current: (_target: NotificationTarget) => {} };

  function Harness() {
    const selectionRef = useRef({ machineId: "local", paneId: "other", generation: 0 });
    const drawerOpenRef = useRef(false);
    const splitRef = useRef(null);
    const splitShownRef = useRef(false);
    const machinesRef = useRef<Machine[]>(machines);
    machinesRef.current = machines;
    const alertsRef = useRef<AlertPrefs>(alerts);
    const alertsOnRef = useRef(true);
    const pushOnRef = useRef(true);
    const statusRef = useRef(new Map());
    const turnStartRef = useRef(new Map());
    const lastTurnRef = useRef(new Map());
    const alertSoundRef = useRef(false);
    api = useAlertSignals({
      locked: false,
      settings,
      selectionRef,
      drawerOpenRef,
      splitRef,
      splitShownRef,
      machinesRef,
      alertsRef,
      alertsOnRef,
      pushOnRef,
      statusRef,
      turnStartRef,
      lastTurnRef,
      alertSoundRef,
    });
    return null;
  }

  await act(async () => {
    await page.render(createElement(Harness));
  });

  return {
    roster(next: Machine) {
      machines = [next];
      api.onRoster([next]);
    },
    status(next: Machine, paneId: string, agentStatus: HerdrPane["agent_status"], extra: Partial<Extract<ServerMessage, { type: "pane-status" }>> = {}) {
      machines = [next];
      api.onPaneStatus(next, { type: "pane-status", pane_id: paneId, agent_status: agentStatus, ...extra }, take);
    },
    exit(next: Machine, paneId: string) {
      machines = [next];
      api.onPaneExited(next, { type: "pane-exited", pane_id: paneId }, take);
    },
  };
}

describe("fork muteSubAgents in useAlertSignals", () => {
  it("silences in-app alerts for parent_pane_id sub-agents when enabled, while parent still alerts", async () => {
    const api = await mountSignals(true);
    const lead = makePane("lead", "working");
    const sub = makePane("sub", "working", { parent_pane_id: "lead", agent_kind: "question" });
    api.roster(makeMachine([lead, sub]));

    api.status(makeMachine([lead, { ...sub, agent_status: "blocked" }]), "sub", "blocked");
    api.status(makeMachine([lead, { ...sub, agent_status: "done" }]), "sub", "done");
    api.status(makeMachine([lead, { ...sub, agent_status: "idle", turn_failed: true }]), "sub", "idle", { turn_failed: true });
    api.exit(makeMachine([lead, sub]), "sub");
    expect(cards).toEqual([]);

    api.status(makeMachine([{ ...lead, agent_status: "done" }, sub]), "lead", "done");
    expect(cards.map((c) => `${c.paneId}:${c.kind}`)).toEqual(["lead:done"]);
  });

  it("alerts for parent_pane_id sub-agents when muteSubAgents is disabled", async () => {
    const api = await mountSignals(false);
    const lead = makePane("lead", "working");
    const sub = makePane("sub", "working", { parent_pane_id: "lead", agent_kind: "question" });
    api.roster(makeMachine([lead, sub]));

    api.status(makeMachine([lead, { ...sub, agent_status: "blocked" }]), "sub", "blocked");
    expect(cards.map((c) => `${c.paneId}:${c.kind}`)).toEqual(["sub:blocked"]);
  });
});
