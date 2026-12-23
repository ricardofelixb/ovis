import { describe, expect, it } from "bun:test";
import { FORK_SHARED_SETTING_KEYS, helperAlertsMuted } from "./alerts.ts";
import { SHARED_SETTING_KEYS } from "../preferences.ts";

describe("fork helperAlertsMuted", () => {
  it("shares muteSubAgents across devices", () => {
    expect(FORK_SHARED_SETTING_KEYS).toContain("muteSubAgents");
    expect(SHARED_SETTING_KEYS as readonly string[]).toContain("muteSubAgents");
  });

  it("mutes panes with parent_pane_id by default and when enabled", () => {
    expect(helperAlertsMuted(undefined, { parent_pane_id: "t1" })).toBe(true);
    expect(helperAlertsMuted(true, { parent_pane_id: "t1" })).toBe(true);
    expect(helperAlertsMuted(false, { parent_pane_id: "t1" })).toBe(false);
  });

  it("never mutes panes without parent_pane_id", () => {
    expect(helperAlertsMuted(true, {})).toBe(false);
    expect(helperAlertsMuted(true, undefined)).toBe(false);
  });
});
