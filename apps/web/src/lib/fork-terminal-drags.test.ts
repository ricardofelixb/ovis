import { describe, expect, it } from "bun:test";
import { programReadsDrags } from "./programDrags.ts";
import { terminalScreen } from "../../../../packages/terminal/terminalScreen.ts";
import { terminalMountHarness } from "./useTerminalMount.fixture.ts";

describe("fork terminal drag pass-through", () => {
  const { mountTerminal } = terminalMountHarness();

  it.each([
    { agent: "opencode", terminal_title: null, terminal_title_stripped: null },
    { agent: null, terminal_title: null, terminal_title_stripped: "zoe" },
  ])("keeps a plain drag with the program: %o", async (pane) => {
    const { screen, term, receivePty } = await mountTerminal({
      deps: { agentRef: { current: pane.agent }, readsDragsRef: { current: programReadsDrags(pane) } },
    });
    await receivePty("\x1b[?1000;1006hhello world");
    term.select(0, 0, 3);
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, buttons: 1, clientX: 10, clientY: 12 });
    Object.defineProperty(down, "isTrusted", { value: true });
    screen.dispatchEvent(down);
    expect(down.shiftKey).toBe(false);
    expect(terminalScreen(term).hasSelection()).toBe(false);
  });
});
