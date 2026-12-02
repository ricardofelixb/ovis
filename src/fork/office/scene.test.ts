import { describe, expect, it } from "bun:test";

import { ROOM } from "./palette.ts";
import { scene, sceneLayout, type Box } from "./scene.ts";

describe("the pixel office's room", () => {
  it("runs its floor out to the card's own border, with no dark strip along its sides or foot", () => {
    const [W, H, room] = [460, 340, 200];
    const { px } = scene(W, H, { now: new Date(2026, 10, 30, 3), needYou: 0, load: 1, shipped: 0, room, needYouWord: "NEED YOU" });
    const { yH } = sceneLayout(W, H, room);
    /** the color drawn last at a point, as the svg paints it */
    const at = (x: number, y: number): string | undefined => px.filter((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h).at(-1)?.c;
    const edges = [
      ...[yH + 30, H - 40].flatMap((y) => [at(3, y), at(W - 2, y)]),
      ...[40, 200, 400].map((x) => at(x, H - 2)),
    ];
    expect(edges.filter((c) => c !== ROOM.floor && c !== ROOM.tile)).toEqual([]);
  });

  // a Xiaomi Fold's drawer: the office is shorter than the sidebar's default, so its wall is between the least one and 520
  it.each([440, 480, 512])("keeps the board between the plant and the water cooler on a %ipx wall, clear of the cooler and the rack", (room) => {
    const L = sceneLayout(380, room, room);
    const B = L.board!;
    expect(B).not.toBeNull();
    const cooler = { x: L.cw, y: L.base - 54, w: 20, h: 54 }, rack = { x: L.rackX - 6, y: 0, w: L.rackW + 6, h: L.base };
    const meets = (a: Box, b: Box): boolean => a.x - 2 < b.x + b.w && b.x < a.x + a.w + 2 && a.y - 5 < b.y + b.h && b.y < a.y + a.h + 2;
    expect([meets(B, cooler), meets(B, rack), B.y + B.h + 2 <= L.base]).toEqual([false, false, true]);
  });
});
