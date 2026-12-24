import type { HerdrPane } from "../../../../packages/protocol/protocol.ts";
import type { PushService } from "../../services/notify/push-payload.ts";

/**
 * Each PC's panes as its last snapshot listed them, for what an alert depends on beyond its own pane state.
 *
 * KEEP ON UPSTREAM SYNC: Required by the fork's `muteSubAgents` switch (packages/protocol/fork/alerts.ts).
 * Do NOT remove in favor of upstream `worker-finish.ts`: upstream only tracks Ovis `tasks.start`/`tasks.assign`
 * workers for finishes, whereas `forkAlertPanes` tracks `parent_pane_id` so every alert from hc-spawned child
 * panes stays muted across push and webhook delivery.
 */
export function forkAlertPanes() {
  const panesOf = new Map<string, readonly HerdrPane[]>();
  return {
    seed(panes: readonly HerdrPane[], machineId: string): void {
      panesOf.set(machineId, panes);
    },
    clear(machineId: string): void {
      panesOf.delete(machineId);
    },
    /** herdr gave a pane a new ID: what is known of it (its parent, its workspace) goes to the new one, for the alert still waiting */
    moved(machineId: string, from: string, to: string, workspaceId?: string): void {
      if (from === to) return;
      const panes = panesOf.get(machineId);
      const pane = panes?.find((candidate) => candidate.pane_id === from);
      if (!panes || !pane) return;
      const others = panes.filter((candidate) => candidate.pane_id !== from && candidate.pane_id !== to)
        .map((candidate) => candidate.parent_pane_id === from ? { ...candidate, parent_pane_id: to } : candidate);
      panesOf.set(machineId, [...others, { ...pane, pane_id: to, ...(workspaceId === undefined ? {} : { workspace_id: workspaceId }) }]);
    },
    /** the pane as last seen, for what its alert depends on: whether another agent started it (packages/protocol/fork/alerts.ts) */
    pane(machineId: string, paneId: string): Pick<HerdrPane, "parent_pane_id"> | undefined {
      return panesOf.get(machineId)?.find((pane) => pane.pane_id === paneId);
    },
  };
}

export type ForkAlertPanes = ReturnType<typeof forkAlertPanes>;

/**
 * Wraps PushService so `alertPanes` tracks pane snapshots, resyncs, moves and resets without touching upstream `push.ts`.
 * KEEP ON UPSTREAM SYNC: mounted around `createPushService` in `apps/host/core/status.ts`.
 */
export function watchAlertPanes(alertPanes: ForkAlertPanes, push: PushService): PushService {
  return {
    ...push,
    seed(panes, machineId = "local", ...rest) {
      alertPanes.seed(panes, machineId);
      push.seed(panes, machineId, ...rest);
    },
    resync(panes, newer, machineId = "local", ...rest) {
      alertPanes.seed(panes, machineId);
      push.resync(panes, newer, machineId, ...rest);
    },
    moved(from, to, status, machineId = "local", workspaceId) {
      alertPanes.moved(machineId, from, to, workspaceId);
      push.moved(from, to, status, machineId, workspaceId);
    },
    resetLocal() {
      alertPanes.clear("local");
      push.resetLocal();
    },
  };
}
