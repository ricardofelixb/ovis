import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { requestForkNotificationPermission } from "../../../../next/bridge/lib/fork/notifications.ts";
import { nativeAlerts } from "../../../../next/bridge/lib/nativeApp.ts";
import type { NotificationState } from "../../../../next/bridge/lib/notifications.ts";
import { useSettings } from "../lib/settings.ts";

/** A shell without push asks once on load when the saved Alerts switch is on. */
export function useForkNotificationState(notifications: NotificationState, setNotifications: Dispatch<SetStateAction<NotificationState>>): void {
  const { settings: { alertsOn } } = useSettings();
  const asked = useRef(false);
  useEffect(() => {
    if (!alertsOn || notifications !== "default" || !nativeAlerts() || asked.current) return;
    asked.current = true;
    void requestForkNotificationPermission().then(setNotifications);
  }, [alertsOn, notifications, setNotifications]);
}
