export const HELPERS_OPEN_KEY = "ovis:agents-helpers-open";

/** the agents whose helpers this device keeps unfolded, by their pin key */
export function loadOpenHelpers(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(HELPERS_OPEN_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((key): key is string => typeof key === "string") : [];
  } catch {
    return [];
  }
}
