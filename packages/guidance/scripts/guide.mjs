#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { catalog, completeTours, slug } from "../lib/catalog.js";

const [command, folder, id, context, title] = process.argv.slice(2);
const read = (file) =>
  JSON.parse(readFileSync(join(folder, file + ".json"), "utf8"));
const save = (file, value) =>
  writeFileSync(
    join(folder, file + ".json"),
    JSON.stringify(value, null, 2) + "\n",
  );
function make() {
  if (!slug(id) || !context?.trim() || !title?.trim())
    throw Error("Use make DIRECTORY ID CONTEXT TITLE");
  mkdirSync(folder, { recursive: true });
  const guides = existsSync(join(folder, "guides.json")) ? read("guides") : [];
  if (
    !Array.isArray(guides) ||
    guides.some((g) => g.id === id || g.contexts.includes(context))
  )
    throw Error("Duplicate guide or context");
  writeFileSync(
    join(folder, id + ".md"),
    "## " + title + "\n\nTODO: Describe the task, result and recovery.\n",
    { flag: "wx" },
  );
  save("guides", [
    ...guides,
    { id, title, contexts: [context], markdown: id + ".md", steps: [] },
  ]);
  console.log(
    "Draft created. Write the article, declare workflows.json independently and run check before building the server feed.",
  );
}
function check() {
  const guides = read("guides").map((g) => {
    if (!("markdown" in g)) return g;
    if (!slug(g.id) || g.markdown !== g.id + ".md" || "body" in g)
      throw Error("Invalid Markdown source");
    const { markdown, ...guide } = g;
    return { ...guide, body: readFileSync(join(folder, markdown), "utf8") };
  });
  const releases = existsSync(join(folder, "releases.json"))
    ? read("releases")
    : [];
  const data = catalog({ guides, releases, updates: "" });
  const flows = read("workflows");
  const strict = process.argv.slice(4).includes("--strict");
  const missing = [];
  if (
    !flows ||
    typeof flows !== "object" ||
    Array.isArray(flows) ||
    !Object.keys(flows).length
  )
    throw Error("Expected workflow declarations");
  for (const [key, flow] of Object.entries(flows)) {
    const guide = guides.find((g) => g.contexts.includes(key));
    if (!guide || guide.id !== flow.guide)
      throw Error("Missing expected guide for " + key);
    const headings = guide.body
      .replace(/^```[^]*?^```.*$/gm, "")
      .split(/\r?\n/)
      .filter((l) => /^#{1,6}\s+/.test(l))
      .map((l) => l.replace(/^#+\s+/, "").trim());
    if (!Array.isArray(flow.headings) || !flow.headings.length)
      missing.push(key);
    else
      for (const h of flow.headings)
        if (!headings.includes(h)) throw Error(key + " missing heading " + h);
  }
  for (const g of guides) {
    if (/\bTODO\b/i.test(g.body)) throw Error("Unfinished article " + g.id);
    for (const key of g.contexts)
      if (!Object.hasOwn(flows, key)) missing.push(key);
    const complete = completeTours(g.tours ?? {});
    for (const start of Object.keys(g.tours ?? {}))
      if (!Object.hasOwn(complete, start))
        throw Error(
          "Missing or circular tour continuation in " + g.id + " from " + start,
        );
  }
  if (missing.length) {
    const message = "Undeclared workflows: " + missing.join(", ");
    if (strict) throw Error(message);
    console.warn(message);
  }
  if (command === "build") console.log(JSON.stringify(data));
  else
    console.log(
      guides.length +
        " guides, " +
        Object.keys(flows).length +
        " workflows, " +
        releases.length +
        " releases checked",
    );
}
try {
  if (!folder) throw Error("Expected a content directory");
  if (command === "make") make();
  else if (["check", "build"].includes(command)) check();
  else throw Error("Use make, check or build");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
