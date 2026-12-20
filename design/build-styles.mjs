import { readFileSync, writeFileSync } from "node:fs";

// Inline the shared templates so either npm archive works on its own.
export function buildStyles() {
  const layouts = readFileSync(
    new URL("./layouts.css", import.meta.url),
    "utf8",
  );
  const styles = readFileSync("src/style.css", "utf8");
  writeFileSync("lib/style.css", styles + "\n" + layouts);
  writeFileSync("lib/style.css.d.ts", "export {};\n");
}
