import type { SetupStepCode } from "../../../../packages/protocol/machines.ts";

export const OWN_UPDATE_STEPS: Record<string, string> = { download: "downloading", dependencies: "installing dependencies", typecheck: "type-checking", build: "building", restart: "restarting" };

export function actionStep(action: "approve" | "answer"): SetupStepCode {
  return { code: action === "approve" ? "installing" : "connecting" };
}

/** A setup step's English, from its code: what SetupJob.step says for logs and older apps */
export function setupStepWords(step: SetupStepCode): string {
  const to = (target: string | null) => target ? ` to v${target}` : "";
  switch (step.code) {
    case "connecting": return "Connecting with SSH keys and ssh-agent…";
    case "fingerprint": return "Verify the server fingerprint";
    case "authentication": return "SSH authentication required";
    case "checking": return "Checking the remote environment…";
    case "review": return "Review the changes on this PC";
    case "installing": return "Installing on this PC…";
    case "install_bundle": return `Installing verified ${step.platform} bundle…`;
    case "install_herdr": return "Installing herdr with its own installer…";
    case "register_key": return "Registering the app SSH key…";
    case "restart_bridge": return "Restarting the verified remote bridge…";
    case "start_bridge": return "Starting the remote bridge…";
    case "own_update_ask": return `Asking this PC's own Ovis to update itself${to(step.target)}…`;
    case "own_update_running": return `This PC's own Ovis is updating itself${to(step.target)}: ${OWN_UPDATE_STEPS[step.stage] ?? step.stage}…`;
    case "own_update_connect": return "Connecting to this PC's updated Ovis…";
    case "headless": return "Starting without Windows sign-in…";
    case "connected": return "Connected";
    case "failed": return "Connection failed";
    case "timed_out": return "Connection timed out";
    case "cancelled": return "Cancelled";
  }
}
