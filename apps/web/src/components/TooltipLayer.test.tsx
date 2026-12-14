import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import { act, createElement } from "react";

import { openPage, type Page } from "../lib/page.fixture.ts";
import { PANE_COVER_SELECTOR } from "../lib/panePresentation.ts";
import { TooltipLayer } from "./TooltipLayer.tsx";

let page: Page;

beforeEach(() => {
  jest.useFakeTimers();
  page = openPage();
  Object.defineProperty(page.window, "innerWidth", { configurable: true, value: 800 });
  Object.defineProperty(page.window, "innerHeight", { configurable: true, value: 600 });
});

afterEach(async () => {
  await page.close();
  jest.useRealTimers();
});

const pointer = (type: string, target: EventTarget, init: { pointerType?: string; relatedTarget?: EventTarget | null } = {}) => {
  act(() => {
    target.dispatchEvent(new page.window.PointerEvent(type, { bubbles: true, pointerType: init.pointerType ?? "mouse", relatedTarget: init.relatedTarget ?? null }) as unknown as Event);
  });
};

const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

const tip = () => page.window.document.querySelector<HTMLElement>('[role="tooltip"]');

const setRect = (el: HTMLElement, x: number, y: number, w: number, h: number) => {
  el.getBoundingClientRect = () => new page.window.DOMRect(x, y, w, h) as unknown as DOMRect;
};

describe("TooltipLayer", () => {
  it("delays on hover, suppresses and restores native title, keeps active over descendants, and avoids pane-cover selectors", async () => {
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "save", title: "Save changes" }, createElement("span", { id: "icon" }, "S")),
      createElement(TooltipLayer),
    ));
    const btn = page.one<HTMLButtonElement>("#save");
    const icon = page.one<HTMLSpanElement>("#icon");
    setRect(btn, 100, 40, 80, 30);

    pointer("pointerover", btn);
    expect(btn.getAttribute("title")).toBeNull();
    advance(200);
    expect(tip()).toBeNull();

    advance(250);
    const card = tip();
    expect(card).not.toBeNull();
    expect(card!.textContent).toBe("Save changes");
    expect(card!.classList.contains("floating-card")).toBe(true);
    expect(card!.getAttribute("popover")).toBe("manual");
    expect(card!.matches(PANE_COVER_SELECTOR)).toBe(false);

    // Moving onto a child inside the button keeps the tooltip active.
    pointer("pointerout", btn, { relatedTarget: icon });
    pointer("pointerover", icon, { relatedTarget: btn });
    expect(tip()?.textContent).toBe("Save changes");

    // Leaving restores the native title attribute.
    pointer("pointerout", icon, { relatedTarget: page.window.document.body });
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("Save changes");
  });

  it("uses a brief warm handoff between adjacent buttons after showing", async () => {
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "a", title: "First" }),
      createElement("button", { type: "button", id: "b", title: "Second" }),
      createElement("button", { type: "button", id: "c", title: "Third" }),
      createElement(TooltipLayer),
    ));
    const [a, b, c] = [page.one<HTMLButtonElement>("#a"), page.one<HTMLButtonElement>("#b"), page.one<HTMLButtonElement>("#c")];
    for (const el of [a, b, c]) setRect(el, 100, 40, 40, 30);

    pointer("pointerover", a);
    advance(450);
    expect(tip()?.textContent).toBe("First");

    // Moving quickly to B updates immediately with no wait.
    pointer("pointerout", a, { relatedTarget: b });
    pointer("pointerover", b, { relatedTarget: a });
    expect(a.getAttribute("title")).toBe("First");
    expect(b.getAttribute("title")).toBeNull();
    expect(tip()?.textContent).toBe("Second");

    // Leaving and waiting past the warm window requires the normal hover delay again.
    pointer("pointerout", b, { relatedTarget: page.window.document.body });
    advance(400);
    pointer("pointerover", c);
    expect(tip()).toBeNull();
    advance(450);
    expect(tip()?.textContent).toBe("Third");
  });

  it("ignores touch pointers and skips iframe title attributes", async () => {
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "touch-btn", title: "Tap me" }),
      createElement("iframe", { id: "frame", title: "Web preview" }),
      createElement(TooltipLayer),
    ));
    const btn = page.one<HTMLButtonElement>("#touch-btn");
    const frame = page.one<HTMLIFrameElement>("#frame");

    pointer("pointerover", btn, { pointerType: "touch" });
    advance(500);
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("Tap me");

    pointer("pointerover", frame);
    advance(500);
    expect(tip()).toBeNull();
    expect(frame.getAttribute("title")).toBe("Web preview");
  });

  it("shows on keyboard focus and hides on blur, pointerdown, Escape, and capture scroll", async () => {
    await page.render(createElement("div", { id: "scroller" },
      createElement("button", { type: "button", id: "btn", title: "Run command" }),
      createElement(TooltipLayer),
    ));
    const scroller = page.one<HTMLDivElement>("#scroller");
    const btn = page.one<HTMLButtonElement>("#btn");
    setRect(btn, 100, 40, 60, 30);

    act(() => { btn.focus(); });
    expect(tip()?.textContent).toBe("Run command");
    expect(btn.getAttribute("title")).toBeNull();

    // Escape hides and restores title.
    act(() => { page.window.document.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }) as unknown as Event); });
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("Run command");

    // Pointer click suppresses focus tooltip.
    pointer("pointerdown", btn);
    act(() => { btn.focus(); });
    expect(tip()).toBeNull();

    // Keyboard interaction re-enables focus tooltip; capture-phase scroll dismisses it.
    act(() => { page.window.document.dispatchEvent(new page.window.KeyboardEvent("keydown", { key: "Tab", bubbles: true }) as unknown as Event); });
    act(() => { btn.blur(); btn.focus(); });
    expect(tip()?.textContent).toBe("Run command");

    act(() => { scroller.dispatchEvent(new page.window.Event("scroll") as unknown as Event); });
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("Run command");

    // Blur dismisses too.
    act(() => { btn.blur(); btn.focus(); });
    expect(tip()?.textContent).toBe("Run command");
    act(() => { btn.blur(); });
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("Run command");
  });

  it("tracks live title mutations, dismisses cleanly when cleared, and restores on unmount", async () => {
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "copy", title: "Copy" }),
      createElement(TooltipLayer),
    ));
    const btn = page.one<HTMLButtonElement>("#copy");
    setRect(btn, 100, 40, 40, 30);

    pointer("pointerover", btn);
    advance(450);
    expect(tip()?.textContent).toBe("Copy");

    // Mid-hover mutation updates immediately and re-suppresses native title.
    await act(async () => {
      btn.setAttribute("title", "Copied");
      await Promise.resolve();
    });
    expect(tip()?.textContent).toBe("Copied");
    expect(btn.getAttribute("title")).toBeNull();

    // Clearing title to empty dismisses without restoring stale text.
    await act(async () => {
      btn.setAttribute("title", "");
      await Promise.resolve();
    });
    expect(tip()).toBeNull();
    expect(btn.getAttribute("title")).toBe("");

    // Unmounting while active restores title if element is still connected.
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "unmount-btn", title: "Restore me" }),
      createElement(TooltipLayer),
    ));
    const unmountBtn = page.one<HTMLButtonElement>("#unmount-btn");
    setRect(unmountBtn, 100, 40, 40, 30);
    pointer("pointerover", unmountBtn);
    advance(450);
    expect(unmountBtn.getAttribute("title")).toBeNull();
    // Re-render without TooltipLayer while keeping the button's props unchanged so React won't rewrite title.
    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "unmount-btn", title: "Restore me" }),
    ));
    expect(unmountBtn.getAttribute("title")).toBe("Restore me");
  });

  it("preserves multiline titles, uses Popover API when present, flips above when clipped, and clamps horizontally", async () => {
    const shown: string[] = [];
    const hidden: string[] = [];
    Object.defineProperty(page.window.HTMLElement.prototype, "showPopover", {
      configurable: true,
      value(this: HTMLElement) { shown.push(this.getAttribute("role") ?? ""); },
    });
    Object.defineProperty(page.window.HTMLElement.prototype, "hidePopover", {
      configurable: true,
      value(this: HTMLElement) { hidden.push(this.getAttribute("role") ?? ""); },
    });
    const origRect = page.window.HTMLElement.prototype.getBoundingClientRect;
    Object.defineProperty(page.window.HTMLElement.prototype, "getBoundingClientRect", {
      configurable: true,
      value(this: HTMLElement) {
        if (this.getAttribute("role") === "tooltip") return new page.window.DOMRect(0, 0, 200, 40);
        return origRect.call(this);
      },
    });

    await page.render(createElement("div", null,
      createElement("button", { type: "button", id: "edge", title: "Line 1\nLine 2" }),
      createElement(TooltipLayer),
    ));
    const btn = page.one<HTMLButtonElement>("#edge");
    setRect(btn, 760, 565, 32, 28);

    act(() => { btn.focus(); });
    const card = tip();
    expect(card).not.toBeNull();
    expect(card!.textContent).toBe("Line 1\nLine 2");
    expect(shown).toEqual(["tooltip"]);
    // Clipped at bottom (565 + 28 + 6 + 40 > 592) -> flips above (565 - 6 - 40 = 519).
    expect(parseFloat(card!.style.top)).toBeLessThan(565);
    // Clipped at right edge (800 - 8 - 200 = 592).
    expect(parseFloat(card!.style.left)).toBeLessThanOrEqual(592);
    expect(parseFloat(card!.style.left)).toBeGreaterThanOrEqual(8);

    act(() => { btn.blur(); });
    expect(hidden).toEqual(["tooltip"]);
  });
});
