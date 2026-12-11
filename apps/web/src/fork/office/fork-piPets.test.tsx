import { expect, spyOn, test } from "bun:test";
import { act } from "react";
import type { Machine } from "../../../../../packages/protocol/machines.ts";
import type { ServerMessage } from "../../../../../packages/protocol/protocol.ts";
import machinesFixture from "../../../site/demo/fixtures/machines.json";
import { MachineSessionRegistry, type MachineSession } from "../../lib/machineSession.ts";
import { MachineSessionsProvider } from "../../lib/machineSessionContext.tsx";
import { openPage } from "../../lib/page.fixture.ts";
import { SettingsProvider, useSettings } from "../../lib/settings.ts";
import { AgentAvatar } from "./AgentAvatar.tsx";
import { PiPetModelsProvider, piProviderPet } from "./piPets.tsx";

test.each([
  ["anthropic", "crab"], ["claude-bridge", "crab"], ["openai", "bot"], ["openai-codex", "bot"],
  ["google", "arch"], ["antigravity", "arch"], ["unknown", undefined],
] as const)("maps Pi's %s provider to %s", (provider, species) => {
  expect(piProviderPet(provider)).toBe(species);
});

test("Pi pets follow a model switch without opening the pane or waiting for a reply", async () => {
  const page = openPage();
  const baseline = machinesFixture.machines[0]! as unknown as Machine;
  const snapshot = baseline.snapshot!;
  const firstPane = { ...snapshot.panes[0]!, agent: "pi" };
  const paneId = firstPane.pane_id;
  const addedPane = { ...snapshot.panes[1]!, agent: "pi" };
  const machine: Machine = { ...baseline, snapshot: { ...snapshot, panes: [firstPane] } };
  let roster = machine;
  const watches: [string, boolean][] = [];
  type Handler = (message: ServerMessage) => void;
  const listeners = new Set<Handler>();
  const tell: Handler = (message) => { for (const listener of listeners) listener(message); };
  let epoch = 0;
  const sessions = new MachineSessionRegistry(() => ({
    socket: { watchDetachedConversation: (pane: string, on: boolean) => { watches.push([pane, on]); return true; } },
    on(listener: Handler) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    connect() {},
    get epoch() { return epoch; },
  }) as unknown as MachineSession);
  let provider = "claude-bridge";
  const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(Object.assign(async () => Response.json({
    source: "pi-transcript", turns: [], metadata: { model: "test", reasoning_effort: null, provider },
  }), { preconnect: globalThis.fetch.preconnect }));
  function View() {
    const { settings, update } = useSettings();
    return <><button type="button" onClick={() => update({ piPetsFollowModel: !settings.piPetsFollowModel })}>Toggle provider pets</button>
      <PiPetModelsProvider machines={[roster]}>
        <div id="first"><AgentAvatar agent="pi" paneId={paneId} /></div>
        <div id="second"><AgentAvatar agent="pi" paneId={paneId} /></div>
        <div id="native"><AgentAvatar agent="codex" paneId={paneId} /></div>
        <div id="other"><AgentAvatar agent="pi" paneId={paneId} machineId="another-pc" /></div>
      </PiPetModelsProvider></>;
  }
  const species = (id: string) => page.one(`#${id} .office-pet`).getAttribute("data-species");
  const toggle = () => act(async () => { page.one<HTMLButtonElement>("button").click(); });
  const render = () => page.render(<SettingsProvider><MachineSessionsProvider machineIds={[machine.id]} sessions={sessions}><View /></MachineSessionsProvider></SettingsProvider>);
  try {
    page.window.localStorage.setItem("ovis:fork-settings", JSON.stringify({ agentsView: "office" }));
    await render();
    expect(species("first")).toBe("sheep");
    expect(watches).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
    await toggle();
    expect(species("first")).toBe("crab");
    expect(species("second")).toBe("crab");
    expect(species("native")).toBe("bot");
    expect(species("other")).toBe("sheep");
    expect(watches).toEqual([[paneId, true]]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    provider = "antigravity";
    await act(async () => tell({ type: "conversation-changed", pane_id: paneId, signature: "same session, new model" }));
    expect(species("first")).toBe("arch");
    expect(species("second")).toBe("arch");
    expect(watches).toEqual([[paneId, true]]);

    // Starting a new Pi in another pane and closing it must not clear or reread the first pet.
    provider = "openai-codex";
    roster = { ...machine, snapshot: { ...snapshot, panes: [firstPane, addedPane] } };
    await render();
    expect(species("first")).toBe("arch");
    expect(watches).toEqual([[paneId, true], [addedPane.pane_id, true]]);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    roster = machine;
    await render();
    expect(species("first")).toBe("arch");
    expect(watches.at(-1)).toEqual([addedPane.pane_id, false]);
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // Replacing the session in the same pane must not keep the old pet.
    roster = { ...machine, snapshot: { ...snapshot, panes: [{ ...firstPane, agent_session: { agent: "pi", kind: "id", source: "test", value: "replacement" } }] } };
    await render();
    expect(species("first")).toBe("bot");
    expect(watches.slice(-2)).toEqual([[paneId, false], [paneId, true]]);
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    provider = "unrecognized";
    epoch++;
    await act(async () => tell({ type: "snapshot", snapshot }));
    expect(species("first")).toBe("sheep");
    expect(watches.at(-1)).toEqual([paneId, true]);
    await toggle();
    expect(watches.at(-1)).toEqual([paneId, false]);
    await act(async () => tell({ type: "conversation-changed", pane_id: paneId, signature: "no longer watched" }));
    expect(fetchSpy).toHaveBeenCalledTimes(5);
  } finally { await page.close(); fetchSpy.mockRestore(); }
});
