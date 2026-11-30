import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { act } from "react";

import type { Machine } from "../../../shared/machines.ts";
import machinesFixture from "../../../site/demo/fixtures/machines.json";
import { AgentSidebar } from "../../components/AgentSidebar.tsx";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { SettingsProvider } from "../../lib/settings.ts";

const machines: Machine[] = JSON.parse(JSON.stringify(machinesFixture.machines));
let page: Page;
const descriptors = new Map<string, PropertyDescriptor | undefined>();

beforeEach(() => {
  page = openPage();
  for (const [key, value] of Object.entries({ HTMLElement: page.window.HTMLElement, Element: page.window.Element, Node: page.window.Node, Event: page.window.Event, CustomEvent: page.window.CustomEvent, ResizeObserver: page.window.ResizeObserver, localStorage: page.window.localStorage })) {
    descriptors.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  Object.assign(page.window, { requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
});

afterEach(async () => {
  await page.close();
  for (const [key, descriptor] of descriptors) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
  descriptors.clear();
});

const all = (selector: string) => [...page.container.querySelectorAll<HTMLElement>(selector)];

async function draw(fork: Record<string, unknown>, onSelect: (machineId: string, paneId: string) => void = () => {}) {
  localStorage.setItem("ovis:fork-settings", JSON.stringify(fork));
  await page.render(<SettingsProvider>
    <AgentSidebar machines={machines} selectedMachineId="local" selectedPaneId="w1C:p1" stateWord={(machine) => machine.state} onSelect={onSelect} />
  </SettingsProvider>);
}

describe("the pixel office", () => {
  it("keeps the Agents list until the office is picked, then draws a desk per row, each with its harness's pet", async () => {
    await draw({});
    const rows = all(".agent-item").map((row) => row.dataset["pane"]);
    expect(rows.length).toBeGreaterThan(1);
    expect(all(".fork-office")).toEqual([]);
    await page.render(null);

    await draw({ agentsView: "office" });
    expect(all(".agent-item")).toEqual([]);
    // as Pixel HQ's: a pet keeps its desk, in the roster's order, not the list's sort by state
    expect(all(".fork-office-desk").map((desk) => desk.dataset["pane"]).sort()).toEqual(rows.sort());
    const species = (pane: string) => all(`.fork-office-desk[data-pane="${pane}"] .office-pet`)[0]?.dataset["species"];
    expect([species("w1C:p1"), species("w1D:p1"), species("w1E:p1")]).toEqual(["crab", "bot", "sheep"]);
    expect(all(".agent-section-toggle")).toHaveLength(1);
  });

  it("opens an agent from its desk, as its row does, and names each desk", async () => {
    const selected: string[][] = [];
    await draw({ agentsView: "office" }, (machineId, paneId) => selected.push([machineId, paneId]));
    const desk = all('.fork-office-desk[data-pane="w1D:p1"] button')[0]!;
    expect(desk.getAttribute("aria-label")).toContain("Needs you");
    await act(async () => { desk.click(); });
    expect(selected).toEqual([["local", "w1D:p1"]]);
    expect(all('.fork-office-desk[data-pane="w1C:p1"] button')[0]!.getAttribute("aria-current")).toBe("true");
  });

  it("seats only the selected workspace's agents with Only this workspace on", async () => {
    await draw({ agentsView: "office", officeThisWorkspace: true });
    expect(all(".fork-office-desk").map((desk) => desk.dataset["pane"])).toEqual(["w1C:p1"]);
  });
});
