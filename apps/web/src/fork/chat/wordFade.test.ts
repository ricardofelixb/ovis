import { describe, expect, test } from "bun:test";

import type { ConversationPart, ConversationTurn } from "../../../../../packages/protocol/protocol.ts";
import { splitWords, takePass, turnWords, WordFade } from "./wordFade.ts";

describe("splitWords", () => {
  test("keeps each word's trailing space and splits CJK by character", () => {
    expect(splitWords("one two  three")).toEqual(["one ", "two  ", "three"]);
    expect(splitWords(" lead")).toEqual([" ", "lead"]);
    expect(splitWords("日本語 ok")).toEqual(["日", "本", "語 ", "ok"]);
  });
});

describe("takePass", () => {
  test("a few words are 60ms apart from now", () => {
    expect(takePass(0, 3, 1000)).toEqual({ pass: { base: 0, step: 60, count: 3 }, cursor: 1180 });
  });

  test("a burst is squeezed into 600ms", () => {
    const { pass } = takePass(0, 33, 1000);
    expect(pass.base).toBe(0);
    expect(pass.step).toBe(600 / 32);
  });

  test("the next update starts where the last one's words stop, never past 600ms out", () => {
    expect(takePass(1120, 2, 1050).pass.base).toBe(70);
    expect(takePass(5000, 2, 1000).pass.base).toBe(600);
  });
});

describe("WordFade", () => {
  test("only an update's new words fade, each keeping its delay", () => {
    const fade = new WordFade();
    fade.update(0, 2, false, true, 0);
    expect(fade.delay("block", 0)).toBeNull();
    expect(fade.update(0, 4, false, false, 100)).toBe(true);
    expect(fade.delay("block", 1)).toBe(0);
    expect(fade.delay("block", 2)).toBe(60);
    expect(fade.delay("block", 1)).toBe(0);
  });

  test("a new reply row fades from its first word; one just opened or shown again does not", () => {
    const fresh = new WordFade();
    fresh.update(3, 1, true, false, 0);
    expect(fresh.delay("block", 0)).toBe(0);
    const opened = new WordFade();
    expect(opened.update(3, 5, true, true, 0)).toBe(false);
    expect(opened.delay("block", 0)).toBeNull();
  });

  test("a settled reply's words are drawn as they are, and only words added after it fade", () => {
    const fade = new WordFade();
    fade.update(0, 2, true, false, 0);
    expect(fade.delay("block", 0)).toBe(0);
    expect(fade.settlesAt).toBe(120 + 250);
    fade.settle();
    expect(fade.settled).toBe(true);
    expect(fade.delay("block", 0)).toBeNull();
    fade.update(0, 3, false, false, 1000);
    expect(fade.settled).toBe(false);
    expect(fade.delay("block", 0)).toBeNull();
    expect(fade.delay("block", 2)).toBe(0);
  });

  test("a row that was there before (a send under it dropped) does not fade again", () => {
    const fade = new WordFade();
    fade.update(1, 2, false, false, 0);
    fade.update(2, 1, true, false, 10);
    fade.update(1, 2, false, false, 20);
    expect(fade.delay("block", 1)).toBeNull();
  });

  test("a word past an update's count waits with its last one, and one drawn after the update is not faded", () => {
    const fade = new WordFade();
    fade.update(0, 2, true, false, 0);
    expect([0, 1, 2, 3].map((slot) => fade.delay("block", slot))).toEqual([0, 60, 60, 60]);
    fade.commit();
    expect(fade.delay("unfolded", 0)).toBeNull();
    fade.update(0, 2, true, false, 10);
    expect(fade.delay("unfolded", 1)).toBeNull();
  });

  test("a word drawn again goes on from where its fade is, and one that faded in is drawn as it is", () => {
    const fade = new WordFade();
    fade.update(0, 2, true, false, 1000);
    expect([0, 1].map((slot) => fade.delay("block", slot))).toEqual([0, 60]);
    fade.commit();
    fade.update(0, 3, true, false, 1040);
    expect([0, 1, 2].map((slot) => fade.delay("block", slot))).toEqual([-40, 20, 80]);
    fade.commit();
    fade.update(0, 4, true, false, 1280);
    expect([0, 1, 2, 3].map((slot) => fade.delay("block", slot))).toEqual([null, -220, -160, 0]);
  });
});

describe("turnWords", () => {
  const turn = (parts: ConversationPart[]): ConversationTurn => ({ role: "assistant", ts: null, parts });

  test("counts the words Chat draws, not thinking, folded updates or a failed request's row", () => {
    const parts: ConversationPart[] = [
      { kind: "thinking", text: "one two three" },
      { kind: "text", text: "an update", phase: "commentary" },
      { kind: "text", text: "request failed badly", failed: true },
      { kind: "text", text: "the final answer here" },
    ];
    expect(turnWords(turn(parts), false, true)).toBe(6);
    expect(turnWords(turn(parts), true, true)).toBe(4);
    expect(turnWords(turn(parts), false, false)).toBe(9);
  });
});
