import { lazy, useEffect, useMemo } from "react";
import { LazySurface } from "../components/LazySurface.tsx";
import type { Machine } from "../../../../packages/protocol/machines.ts";
import { pageTitle } from "../lib/headerSessions.ts";
import { useNotificationState } from "../lib/useNotifications.ts";
import { useForkNotificationState } from "./notifications.ts";
import { forgetComputerLogins, useComputerView } from "./computer/computerSettings.ts";
import { PiVoiceView } from "./voice/PiVoiceView.tsx";
import { useSpeakReplies } from "./voice/speakReplies.tsx";
import { useInboxWidget } from "./inboxWidget.ts";

const ComputerView = lazy(() => import("./computer/ComputerView.tsx").then(({ ComputerView }) => ({ default: ComputerView })));

/** The fork's desktop, phone voice and alert hooks. */
export function useForkApp({ machines, allMachines }: {
  machines: Machine[];
  /** The roster with the hidden agents, for the read-aloud replies that must not lose them. */
  allMachines: Machine[];
}) {
  const notificationState = useNotificationState();
  useForkNotificationState(notificationState.notifications, notificationState.setNotifications);
  const [screenMachineId, setScreenMachineId, keptScreenId] = useComputerView();
  const machineName = (id: string) => machines.find((item) => item.id === id)?.name ?? id;
  useSpeakReplies(allMachines);
  useInboxWidget();
  const desktopId = screenMachineId ?? keptScreenId;
  const desktopName = desktopId === null ? null : machineName(desktopId);
  const desktopHidden = screenMachineId === null;
  const computerView = useMemo(() => desktopId !== null && desktopName !== null ? (
    <LazySurface key={desktopId} mode="page" hidden={desktopHidden} onClose={() => setScreenMachineId(null)}>
      <ComputerView machineId={desktopId} machineName={desktopName} hidden={desktopHidden} />
    </LazySurface>
  ) : null, [desktopId, desktopName, desktopHidden, setScreenMachineId]);
  return {
    ...notificationState,
    screenMachineId, setScreenMachineId, machineName, forgetComputerLogins, computerView,
    phoneVoice: <PiVoiceView />,
  };
}

export function useForkWindowTitle(tabTitle: string | null, waiting: number, screenName: string | null, machine: Machine | undefined, machineId: string, paneId: string | null): void {
  useEffect(() => {
    // Desktop scripts use [host pane]; Screen's prefix enables remote keyboard pass-through.
    const host = machine?.kind === "local" ? machine.name : machine?.target?.destination;
    const suffix = host && paneId ? ` [${host} ${paneId}]` : "";
    const paneTitle = tabTitle ? `${tabTitle} · ${machine?.name ?? machineId}` : null;
    document.title = screenName === null
      ? pageTitle(paneTitle, paneTitle ? `Ovis${suffix}` : "Ovis", waiting)
      : `Screen · ${pageTitle(screenName, `Ovis${suffix}`, waiting)}`;
  }, [tabTitle, waiting, screenName, machine, machineId, paneId]);
}
