import { expect, it } from "vitest";
import { progress } from "./tour.js";
import type { Guide } from "./catalog.js";
const step = { target: "field", text: "Look here" };
const guide: Guide = {
  id: "people",
  contexts: ["one", "two", "three"],
  title: "People",
  body: "Choose a person",
  steps: [],
  tours: {
    one: [{ ...step, advanceOn: "click", nextContext: "two" }],
    two: [step, step],
    three: [step],
  },
};
it("counts only the pages linked from the actual starting screen", () => {
  expect(progress(guide, "one", "one")).toEqual({ offset: 0, total: 3 });
  expect(progress(guide, "one", "two")).toEqual({ offset: 1, total: 3 });
  expect(progress(guide, "two", "two")).toEqual({ offset: 0, total: 2 });
  expect(progress(guide, "one", "three").offset).toBe(-1);
});
