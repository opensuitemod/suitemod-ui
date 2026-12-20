import { expect, it } from "vitest";
import {
  catalog,
  search,
  progressKey,
  articleUrl,
  createSearch,
} from "./catalog";
const guide = {
  id: "new",
  title: "Profile",
  body: "Create an account",
  steps: [{ target: "email", text: "Check address" }],
  contexts: ["users/create"],
};
it("searches across steps and body", () => {
  expect(search([guide], " ADDRESS   account")).toEqual([guide]);
  expect(search([guide], "grant")).toEqual([]);
});
it("rejects duplicate ids and arbitrary DOM selectors", () => {
  expect(catalog({ guides: [guide], updates: "" }).guides).toEqual([guide]);
  for (const guides of [
    [guide, guide],
    [null],
    [{ ...guide, steps: [{ target: "body *", text: "Address" }] }],
  ])
    expect(() => catalog({ guides, updates: "" })).toThrow();
});
it("separates panel users and changed step lists", () => {
  expect(progressKey("a", guide)).not.toEqual(progressKey("b", guide));
  expect(progressKey("a", guide)).not.toEqual(
    progressKey("a", { ...guide, steps: [] }),
  );
});
it("ranks multilingual titles before summaries and body matches", () => {
  const matches = search(
    [
      { ...guide, body: "gestión" },
      { ...guide, summary: "gestión" },
      { ...guide, title: "Gestión" },
    ],
    "gestion",
  );
  expect(matches[0].title).toEqual("Gestión");
  expect(matches[1].summary).toEqual("gestión");
});
it("rejects ambiguous matches, bad dates and invalid tour transitions", () => {
  expect(() =>
    catalog({ updates: "", guides: [guide, { ...guide, id: "two" }] }),
  ).toThrow();
  expect(() =>
    catalog({
      updates: "",
      guides: [guide],
      releases: [
        {
          title: "New",
          body: "Test",
          id: "new",
          module: "Staff",
          date: "2026-02-30",
        },
      ],
    }),
  ).toThrow();
  const s = {
    target: "email",
    text: "Check",
    advanceOn: "click",
    nextContext: "page",
  };
  for (const tours of [
    { unknown: [s] },
    { "users/create": [s, s] },
    { "users/create": [{ ...s, advanceOn: "valid" }] },
  ])
    expect(() =>
      catalog({ guides: [{ ...guide, tours }], updates: "" }),
    ).toThrow();
});
it("orders module priorities and denies off-site guide actions", () => {
  const task = {
    ...guide,
    id: "second",
    module: "Access",
    contexts: ["access"],
    action: { label: "Go", href: "/access" },
  };
  expect(
    catalog({ guides: [guide, task], updates: "", moduleOrder: ["Access"] })
      .guides[0].id,
  ).toEqual("second");
  for (const href of ["//remote", "/\\remote", "javascript:x"])
    expect(() =>
      catalog({
        guides: [{ ...task, action: { href, label: "Open" } }],
        updates: "",
      }),
    ).toThrow();
});
it("keeps module filters and indexes isolated by snapshot", () => {
  const original = createSearch([
    guide,
    { ...guide, title: "Purchasing", module: "Orders" },
  ]);
  expect(original("purchasing", "Orders")).toHaveLength(1);
  expect(original("purchasing", "Support")).toEqual([]);
  expect(original("  ")).toHaveLength(2);
  expect(createSearch([])("purchasing")).toEqual([]);
});
it("preserves an existing help URL query and fragment", () => {
  expect(articleUrl("/office/help?lang=es&guide=old#main", "new")).toBe(
    "/office/help?lang=es&guide=new#main",
  );
});
