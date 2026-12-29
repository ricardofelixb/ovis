import { recall, remember } from "../remember.ts";
import { HOME, PAGE, screenAt } from "../way.ts";
import { go } from "../go.ts";
import { ApiError } from "@ovis/sdk/host-http";

const PREFIX = "ovis:fork-list:";
// logins an older Computer view kept on this device; nothing reads them, a sign-out wipes them
const LOGIN_PREFIX = "ovis:computer-login:";

/** A place's last list, kept on this device so the next visit draws it while it is read again. The hosted app serves
    every PC from one origin, so each PC's list has a key of its own, as its PC order does (lib/machineOrder.ts). */
export function keptPlaceList<T>(place: string, parse: (value: unknown) => T | null) {
  const key = `${PREFIX}${place}${PAGE === null ? "" : `:${PAGE}`}`;
  return {
    read(): T | null { const raw = recall(key); try { return raw === null ? null : parse(JSON.parse(raw)); } catch { return null; } },
    set(value: T | null): void { remember(key, value === null ? null : JSON.stringify(value)); },
  };
}

const forgets = new Set<() => void | Promise<void>>();
/** What a place holds in memory goes with its kept list. A promise is a last save on its way to the PC. */
export const onPlaceListsForgotten = (forget: () => void | Promise<void>): void => { forgets.add(forget); };

/** A sign-out waits this long for a last save, and no longer: the PC may be out of reach. */
const LAST_SAVE_MS = 3000;

/** No list stays on a device that is no longer signed in. The place closes too: one still open would ask for its list
    again, and the PC may answer until the sign-out reaches it. Done at once; the promise is for the last saves, which
    need the sign-in. */
export async function forgetPlaceLists(): Promise<void> {
  const saves = [...forgets].map((forget) => forget()).filter((save) => save instanceof Promise);
  if (/^\/(?:notes|github)(?:\/|$)/.test(screenAt(location.href))) go(`${HOME}/`, true);
  try {
    for (const name of Object.keys(window.localStorage)) if (name.startsWith(PREFIX) || name.startsWith(LOGIN_PREFIX)) window.localStorage.removeItem(name);
  } catch { /* storage may be disabled */ }
  if (saves.length === 0) return;
  let late: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.allSettled(saves), new Promise((resolve) => { late = setTimeout(resolve, LAST_SAVE_MS); })]);
  clearTimeout(late);
}

/** The PC, or its gh, no longer lets this device read the list. */
export const signedOutOf = (reason: unknown): boolean =>
  reason instanceof ApiError && (reason.status === 401 || reason.status === 403 || reason.code === "gh_signed_out");
