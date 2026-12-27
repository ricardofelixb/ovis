import { paneNotificationTag, pcNotificationTag } from "../../../../packages/protocol/notify-policy.ts";
import { nativeAlerts, nativeAlertsState, requestNativeAlerts, showNativeAlert, type NativeAlertsState } from "../nativeApp.ts";

let nativeState: NativeAlertsState = "default";
export const forkNotificationState = (): NativeAlertsState => nativeState;
export async function refreshForkNotificationState(): Promise<void> {
  if (nativeAlerts()) nativeState = await nativeAlertsState();
}
export async function requestForkNotificationPermission(): Promise<NativeAlertsState> {
  return nativeState = await requestNativeAlerts();
}

/** Native taps return through notificationTarget, just like service-worker taps. */
export async function forkAlert(paneId: string | null, title: string, body: string, machineId: string, workspaceId?: string): Promise<boolean> {
  if (!nativeAlerts()) return false;
  const tag = paneId === null ? pcNotificationTag(machineId) : paneNotificationTag(paneId, machineId);
  if (nativeState === "granted" && document.hidden) await showNativeAlert({ title, body, tag, pane_id: paneId, machine_id: machineId, ...(workspaceId ? { workspace_id: workspaceId } : {}) }).catch(() => {});
  return true;
}
