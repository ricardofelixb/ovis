import { expect, it, spyOn } from "bun:test";
import { handlers, useStatusFixtures } from "./status.fake.ts";

const { hub } = useStatusFixtures();

it("forwards the new workspace to the push service when a pane moves", () => {
  const { status } = hub();
  const moved = spyOn(status.push, "moved");
  try {
    handlers.onPaneMoved("w1:p1", "w2:p1", "idle", "w2");
    expect(moved).toHaveBeenCalledWith("w1:p1", "w2:p1", "idle", "local", "w2");
  } finally {
    moved.mockRestore();
  }
});
