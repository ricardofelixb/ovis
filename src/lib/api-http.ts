import { apiFetch } from "./api-request-id.ts";
import { t } from "./i18n.ts";

/**
 * `code` is the server's error-envelope code when it sent one, so callers can branch on `status`
 * (401 = the token gate) without parsing the message.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;
  readonly detail: string;
  readonly retryAfterMs: number | null;
  readonly fromStatusText: boolean;

  constructor(url: string, status: number, detail: string, code: string | null, retryAfterMs: number | null = null, fromStatusText = false) {
    super(`${url} failed (${status}): ${detail}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.retryAfterMs = retryAfterMs;
    this.fromStatusText = fromStatusText;
  }
}

export const routeMissing = (error: unknown): boolean => error instanceof ApiError && error.status === 404 && error.code === "not_found";

const LOCALIZED_ERRORS: Readonly<Record<string, () => string>> = {
  pc_add_source_bound: () => t("This PC is in an account. Add PCs from your account."),
  pc_add_target_bound: () => t("That PC is in an account. Add it from that account."),
  pc_add_account_unavailable: () => t("Can't add a PC right now. Try again in a moment."),
  remote_response_too_large: () => t("The other PC's answer was larger than this app accepts"),
  remote_response_invalid: () => t("The other PC's answer could not be read"),
  // what a PC answers a device it refuses: where the act can be done instead (apps/host/services/access/devices.ts, apps/host/services/access/auth.ts; local_only
  // from a PC from before account devices had a paired device's rights), so a dialog never shows the PC's own English
  older_device: () => t("Remove it on that PC, or from a device that was added to that PC before it."),
  local_required: () => t("Do this on that PC itself."),
  local_only: () => t("This can only be done on that PC itself."),
  read_only: () => t("This device can only watch."),
  locked: () => t("This PC is locked: only devices approved on its own screen can open it."),
};

/** Whether an answer's detail is this app's own words for its code, not the server's message. */
export const localizedError = (error: ApiError): boolean => error.code !== null && Object.hasOwn(LOCALIZED_ERRORS, error.code);

export async function errorFrom(url: string, response: Response): Promise<ApiError> {
  let detail = response.statusText;
  let fromStatusText = true;
  let code: string | null = null;
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } };
    if (body.error?.message) { detail = body.error.message; fromStatusText = false; }
    if (body.error?.code) code = body.error.code;
  } catch {
  }
  if (code !== null && Object.hasOwn(LOCALIZED_ERRORS, code)) { detail = LOCALIZED_ERRORS[code]!(); fromStatusText = false; }
  const retryAfter = response.headers.get("retry-after");
  const seconds = retryAfter !== null && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter.trim()) : null;
  return new ApiError(url, response.status, detail, code, seconds === null ? null : seconds * 1000, fromStatusText);
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(url, init);
  if (!response.ok) throw await errorFrom(url, response);
  return (await response.json()) as T;
}

export async function sendJson(url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body: unknown, keepalive = false): Promise<Response> {
  const response = await apiFetch(url, {
    method,
    headers: { "content-type": "application/json", "x-herdr-machine": "1" },
    body: JSON.stringify(body),
    ...(keepalive ? { keepalive } : {}),
  });
  if (!response.ok) throw await errorFrom(url, response);
  return response;
}
