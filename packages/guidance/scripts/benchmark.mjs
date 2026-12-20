import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { createSearch, search } from "../lib/catalog.js";

// Synthetic search only. No fetch, catalog validation, rendering or persistence.
const guides = Array.from({ length: 1000 }, (_, i) => ({
  id: "p" + i,
  contexts: ["context-" + i],
  title: "Receiving " + i,
  body:
    "Comprobar el envío, la dirección y el artículo solicitado. ".repeat(12) +
    (i % 5 ? "" : "blue bin"),
  module: "Receiving",
  steps: [{ target: "quantity", text: "Count units" }],
}));
const queries = [
  "",
  "b",
  "bl",
  "blu",
  "blue",
  "blue bin",
  "dirección",
  "count envio",
  "none",
];
const reuse = createSearch(guides);
for (const q of queries) assert.deepEqual(reuse(q), search(guides, q));
function median(fn) {
  const times = [];
  for (let i = 0; i < 36; i++) {
    const start = performance.now();
    fn();
    if (i >= 5) times.push(performance.now() - start);
  }
  return times.sort((a, b) => a - b)[15].toFixed(2);
}
console.log(
  process.version,
  process.platform,
  process.arch,
  guides.length,
  "guides, median of 31 runs in ms",
);
console.log(
  "First nonempty query including index",
  median(() => createSearch(guides)("b")),
);
console.log(
  "Nine queries on a fresh feed",
  median(() => {
    const run = createSearch(guides);
    for (const q of queries) run(q);
  }),
);
console.log(
  "Nine queries reusing the index",
  median(() => {
    for (const q of queries) reuse(q);
  }),
);
