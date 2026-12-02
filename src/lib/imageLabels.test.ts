import { describe, expect, it } from "bun:test";
import { imageMentions } from "./chatImages.ts";
import { imageMention } from "./compose.ts";
import { expandImageLabels, imageLabel, labelImages, nextImageNumber, type DraftImages } from "./imageLabels.ts";

const path = (name: string) => `/tmp/proj/.ovis/${name}-20261116-101010-0123abcd.png`;

describe("image labels in the message box", () => {
  it("is the label the sent message's chip shows", () => {
    expect(imageLabel(3)).toBe("[Image #3]");
  });

  it("numbers a saved draft's uploads in reading order, as the sent message does", () => {
    const held: DraftImages = new Map();
    const saved = `${imageMention(path("a"))}and ${imageMention(path("b"))}why?`;
    const box = labelImages("pc", saved, held);
    expect(box).toBe("[Image #1] and [Image #2] why?");
    expect([...held]).toEqual([[1, path("a")], [2, path("b")]]);
    expect(imageMentions("pc", saved).map(({ n }) => n)).toEqual([1, 2]);
    // what the box shows goes back out exactly as saved
    expect(expandImageLabels(box, held)).toBe(saved);
  });

  it("keeps a held image's number, and gives a new upload the next one", () => {
    const held: DraftImages = new Map([[2, path("b")]]);
    expect(labelImages("pc", `@${path("a")} @${path("b")}`, held)).toBe("[Image #3] [Image #2]");
    expect(nextImageNumber(held, "")).toBe(4);
  });

  it("never numbers a new image as a label typed by hand", () => {
    expect(nextImageNumber(new Map(), "see [Image #4] here")).toBe(5);
  });

  it("leaves a typed path that is not an upload, and a label the draft does not hold, as text", () => {
    const held: DraftImages = new Map([[1, path("a")]]);
    expect(labelImages("pc", "look at @docs/shot.png", held)).toBe("look at @docs/shot.png");
    expect(expandImageLabels("[Image #2] and [Image #1]", held)).toBe(`[Image #2] and @${path("a")}`);
  });

  it("drops an image whose label was edited or deleted", () => {
    const held: DraftImages = new Map([[1, path("a")], [2, path("b")]]);
    expect(expandImageLabels("x[Image #1] [Image #2", held)).toBe("x[Image #1] [Image #2");
    expect(expandImageLabels("[Image #01] [Image #2]!", held)).toBe("[Image #01] [Image #2]!");
  });

  it("expands every label still held, line breaks and all", () => {
    const held: DraftImages = new Map([[1, path("a")], [2, path("b")]]);
    expect(expandImageLabels("[Image #1]\n[Image #2] [Image #1]", held)).toBe(`@${path("a")}\n@${path("b")} @${path("a")}`);
  });
});
