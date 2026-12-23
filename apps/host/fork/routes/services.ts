import type { WebSocketHandler } from "bun";
import type { DeviceStore } from "../../services/access/devices.ts";
import { OmarchyThemeStore } from "../services/omarchy-themes.ts";
import { PiVoiceHub, withPiVoiceSockets, type PiVoiceSocketData } from "../services/pi-voice.ts";
import { withScreenSockets, type ScreenSocketData } from "./screen.ts";
import type { VirtualSocketHandlers } from "../../relay/virtual-socket.ts";

export type ForkSocketData = ScreenSocketData | PiVoiceSocketData;
export interface ForkServices {
  readonly omarchyThemes: OmarchyThemeStore;
  readonly piVoice: PiVoiceHub;
}

export function createForkServices(stateDir: string, devices: DeviceStore): ForkServices {
  return {
    omarchyThemes: new OmarchyThemeStore(stateDir),
    piVoice: new PiVoiceHub({ onRevoke: (id, close) => devices.onRevoke(id, close) }),
  };
}

export function forkRelayVoice(hub: PiVoiceHub): VirtualSocketHandlers<PiVoiceSocketData> {
  return { open: (socket) => hub.open(socket), message: (socket, frame) => hub.message(socket, frame), close: (socket) => hub.close(socket) };
}

export function withForkSockets<T extends object>(core: WebSocketHandler<T>, services: ForkServices): WebSocketHandler<T | ForkSocketData> {
  return withPiVoiceSockets(withScreenSockets(core), services.piVoice);
}
