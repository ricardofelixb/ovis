import { afterEach, beforeEach, expect, test } from "bun:test";
import { openPage, type Page } from "../../lib/page.fixture.ts";
import { forgetPlaceLists, keptPlaceList } from "./placeList.ts";

const list = keptPlaceList<string[]>("test", (value) => Array.isArray(value) ? value as string[] : null);
const pc = (id: string) => `http://localhost/s/${id}/`;
const A = "a".repeat(32), B = "b".repeat(32);

let page: Page;
beforeEach(() => {
  page = openPage(pc(A));
  page.window.document.head.innerHTML = '<meta name="ovis-shell" content="relay">';
});
afterEach(() => page.close());

test("the hosted app keeps each PC's list apart, and a sign-out forgets them all", async () => {
  list.set(["on A"]);
  page.window.happyDOM.setURL(pc(B));
  expect(list.read()).toBeNull();
  list.set(["on B"]);
  page.window.happyDOM.setURL(pc(A));
  expect(list.read()).toEqual(["on A"]);
  window.localStorage.setItem("ovis:other", "stays");
  await forgetPlaceLists();
  expect(list.read()).toBeNull();
  expect(Object.keys(window.localStorage)).toEqual(["ovis:other"]);
});
