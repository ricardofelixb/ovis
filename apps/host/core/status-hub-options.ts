import type { TailnetPcsOptions } from "../services/machines/tailnet-pcs.ts";
import type { SshCandidatesOptions } from "../services/machines/ssh-candidates.ts";
import type { RelaySocket } from "../../../packages/mux/relay-channel.ts";
import type { HerdrMachineProfile } from "../services/machines/herdr-profiles.ts";
import type { OrderSequence } from "../platform/order-sequence.ts";
import type { OpenCodePromptState } from "../agents/opencode/opencode-prompt.ts";
import type { Telemetry } from "../services/telemetry.ts";
import type { AlertTiming } from "../services/notify/push-payload.ts";
import type { PaneContext } from "../../../packages/protocol/protocol.ts";

export interface StatusHubOptions {
  stateDir?: string;
  codexHome?: string;
  telemetry?: Telemetry;
  machines?: boolean;
  relayPcSocket?: (url: string) => RelaySocket;
  relayPcDirectSocket?: (url: string) => RelaySocket;
  pcUpdateTimings?: { pollMs?: number; startMs?: number; checkMs?: number; offerMs?: number };
  tailnetPcs?: TailnetPcsOptions;
  sshCandidates?: SshCandidatesOptions;
  herdrProfiles?: () => Promise<HerdrMachineProfile[]>;
  alertTiming?: Partial<AlertTiming>;
  serverId?: () => string | undefined;
  pushLoopbackHttp?: boolean;
  backgroundWait?: { grace: number; limit: number };
  statusNow?: () => number;
  desktopActivity?: boolean;
  openCodeState?: OpenCodePromptState;
  herdrIdentity?: () => string | null;
  opencodeDb?: string;
  openCodeStateDir?: string;
  orderSequence?: OrderSequence;
  seenMoved?: (from: string, to: string, renumber: (id: number) => number) => void;
  /** a pane that ended, closed or moved to another ID: what was kept under its ID is no longer that pane's */
  paneVacated?: (paneId: string) => void;
  resetLocalPaneBindings?: () => void;
  /** context the agent's launch extension last reported, for this pane's agent kind */
  hookContextOf?: (paneId: string, kind: string | null | undefined) => PaneContext | null | undefined;
  /** what herdr sees in front, so a launch cannot keep reporting after the pane changes hands */
  observeHookAgent?: (paneId: string, kind: string | null) => void;
  /** runs each tick of the card reads (CARD_READ_MS) and returns how to stop them; tests tick by hand */
  cardTimer?: (tick: () => Promise<void>) => () => void;
}
