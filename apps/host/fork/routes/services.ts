import type { WebSocketHandler } from "bun";
import { OmarchyThemeStore } from "../services/omarchy-themes.ts";
import { withScreenSockets, type ScreenSocketData } from "./screen.ts";

export type ForkSocketData = ScreenSocketData;
export interface ForkServices {
  readonly omarchyThemes: OmarchyThemeStore;
}

export function createForkServices(stateDir: string): ForkServices {
  return { omarchyThemes: new OmarchyThemeStore(stateDir) };
}

export function withForkSockets<T extends object>(core: WebSocketHandler<T>): WebSocketHandler<T | ForkSocketData> {
  return withScreenSockets(core);
}
