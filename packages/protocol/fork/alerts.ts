/**
 * Fork settings shared across every browser of a server (packages/protocol/preferences.ts SHARED_SETTING_KEYS)
 * so the server reads them too.
 *
 * KEEP ON UPSTREAM SYNC: Do NOT retire `muteSubAgents` in favor of upstream's `Task for another agent finished`
 * (worker-finish.ts / commit 040899751). They solve different problems:
 * - Upstream only quiets finishes of panes assigned via Ovis's in-memory `tasks.start` / `tasks.assign`, and still
 *   alerts on questions, errors, 5-minute parent idle, restarts, and any child pane spawned outside Ovis tasks.
 * - `muteSubAgents` silences EVERY alert (finish, question, error, ended) across every device and channel for any
 *   child pane with herdr-core's `parent_pane_id` (including external orchestrator / hc-spawned sub-agents).
 */
export const FORK_SHARED_SETTING_KEYS = ["muteSubAgents"] as const;

/**
 * Settings → Fork → Mute sub-agents: a helper (a pane another agent started, herdr-core's `parent_pane_id`)
 * tells nothing on any channel, push, webhook, in-app card, chime or notification. The agent that started it tells for it.
 * On unless turned off: a browser sends a shared setting only once it is changed, so the server's document holds
 * none until then, and the server must read that as the browsers' default.
 *
 * KEEP ON UPSTREAM SYNC: distinct from upstream's `worker-finish.ts` (`finishDue`), which only covers Ovis tasks.
 */
export function helperAlertsMuted(muteSubAgents: unknown, pane: { parent_pane_id?: string } | undefined): boolean {
  return muteSubAgents !== false && Boolean(pane?.parent_pane_id);
}
