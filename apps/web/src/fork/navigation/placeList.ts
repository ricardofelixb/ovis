import { createKept, type Kept } from "../../lib/kept.ts";
import { serverIdOfPath, shellMode } from "../../lib/shellMode.ts";
import { ApiError } from "@ovis/sdk/host";
import { closePlace } from "./place.ts";

const PREFIX = "ovis:fork-list:";

/** A place's last list, kept on this device so the next visit draws it while it is read again. The hosted app serves
    every PC from one origin, so each PC's list has a key of its own, as its PC order does (lib/machineOrder.ts). */
export function keptPlaceList<T>(place: string, parse: (value: unknown) => T | null): Kept<T | null> {
  return createKept<T | null>(() => {
    const server = shellMode() === "relay" ? serverIdOfPath(window.location.pathname) : null;
    return `${PREFIX}${place}${server === null ? "" : `:${server}`}`;
  }, (raw) => { try { return raw === null ? null : parse(JSON.parse(raw)); } catch { return null; } });
}

const forgets = new Set<() => void>();
/** What a place holds in memory goes with its kept list. */
export const onPlaceListsForgotten = (forget: () => void): void => { forgets.add(forget); };

/** No list stays on a device that is no longer signed in. The place closes first: one still open would ask for its
    list again, and the PC may answer until the sign-out reaches it. */
export function forgetPlaceLists(): void {
  closePlace();
  for (const forget of forgets) forget();
  try {
    for (const name of Object.keys(window.localStorage)) if (name.startsWith(PREFIX)) window.localStorage.removeItem(name);
  } catch { /* storage may be disabled */ }
}

/** The PC, or its gh, no longer lets this device read the list. */
export const signedOutOf = (reason: unknown): boolean =>
  reason instanceof ApiError && (reason.status === 401 || reason.status === 403 || reason.code === "gh_signed_out");
