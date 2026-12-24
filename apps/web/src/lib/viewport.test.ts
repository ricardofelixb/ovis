import { describe, expect, test } from "bun:test";
import { keyboardAppHeight, keyboardHoldsGrid, keyboardViewportReference, keyboardVisible } from "../../../../packages/terminal/keyboard.ts";

describe("keyboard viewport reference", () => {
  test.each([
    // Chrome 133 with Gboard, then the same resize without a focused field.
    { name: "Android resizes-content", height: 477, large: 533, layout: 477, before: 790, width: 390, active: true, reference: 790, hold: true },
    { name: "unfocused shrink", height: 477, large: 533, layout: 477, before: 790, width: 390, active: false, reference: 533, hold: false },
    { name: "iOS visual shrink", height: 472, large: 852, layout: 852, before: 852, width: 393, active: true, reference: 852, hold: true },
    { name: "dismissed, still focused", height: 790, large: 790, layout: 790, before: 790, width: 390, active: true, reference: 790, hold: false },
    { name: "focused split view", height: 576, large: 600, layout: 600, before: 1000, width: 393, active: true, reference: 600, hold: false },
    { name: "resize without an inset", height: 500, large: 500, layout: 500, before: 800, width: 390, active: false, reference: 500, hold: false },
    { name: "rotation", height: 372, large: 393, layout: 393, before: undefined, width: 852, fitted: 393, active: true, reference: 393, hold: false },
  ])("$name uses the unobstructed height to decide whether to hold the grid", (view) => {
    const { height, large, layout, before, width, active } = view;
    const remembered = before === undefined ? undefined : { large: before, height: before };
    const reference = keyboardViewportReference(height, large, layout, remembered, active);
    const visible = keyboardVisible({ nativeIme: null, keyboardActive: active, virtualKeyboardHeight: 0, viewport: { width, height }, clientWidth: width, reference });
    expect(reference).toBe(view.reference);
    expect(visible).toBe(view.hold);
    expect(keyboardHoldsGrid(visible, width, view.fitted ?? width)).toBe(view.hold);
  });

  test("the native IME distinguishes a docked keyboard from a same-width split at fractional DPRs (#3328, #3329)", () => {
    const remembered = { large: 914, height: 914 };
    for (const [dpr, physical] of [[2.625, 1517], [2.75, 1592], [3.5, 2026], [1.5, 868]] as const) {
      const height = physical / dpr;
      const layout = Math.round(height);
      for (const nativeIme of [null, 288, 0]) {
        const keyboardActive = nativeIme !== 0;
        const reference = keyboardViewportReference(height, height, layout, remembered, keyboardActive);
        const visible = keyboardVisible({ nativeIme, keyboardActive, virtualKeyboardHeight: 0, viewport: { width: 412, height }, clientWidth: 412, reference });
        expect([reference, visible, keyboardHoldsGrid(visible, 412, 412)], `DPR ${dpr}, IME ${nativeIme}`)
          .toEqual([layout, nativeIme === 288, nativeIme === 288]);
      }
    }
  });
});

describe("keyboardAppHeight", () => {
  test("clamps double-counted Android WebView IME shrink back to the already-shrunk layout height", () => {
    // Unpatched Android Capacitor APK on WebView >= 139: DecorView padding already shrank innerHeight
    // from 623 to 343, and unconsumed IME insets shrank visualViewport.height a second time to 63.
    expect(keyboardAppHeight({
      nativeIme: null,
      viewport: { width: 425, height: 63 },
      clientWidth: 425,
      layout: 343,
      reference: 623,
    })).toBe(343);
  });

  test("keeps visualViewport.height on iOS Safari where innerHeight stays at full height", () => {
    expect(keyboardAppHeight({
      nativeIme: null,
      viewport: { width: 393, height: 472 },
      clientWidth: 393,
      layout: 852,
      reference: 852,
    })).toBe(472);
  });

  test("keeps visualViewport.height under normal Android resizes-content and native IME", () => {
    expect(keyboardAppHeight({
      nativeIme: null,
      viewport: { width: 412, height: 477 },
      clientWidth: 412,
      layout: 477,
      reference: 790,
    })).toBe(477);
    expect(keyboardAppHeight({
      nativeIme: 288,
      viewport: { width: 412, height: 577.9 },
      clientWidth: 412,
      layout: 578,
      reference: 914,
    })).toBe(577.9);
  });

  test("does not override visualViewport.height while pinch-zoomed", () => {
    expect(keyboardAppHeight({
      nativeIme: null,
      viewport: { width: 212, height: 180 },
      clientWidth: 425,
      layout: 343,
      reference: 623,
    })).toBe(180);
  });
});
