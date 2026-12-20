import { expect, it } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
it("generates a draft without overwriting it and checks required Markdown sections", () => {
  const dir = mkdtempSync(join(tmpdir(), "guidance-test-"));
  function run(command: string, ...args: string[]) {
    return spawnSync(
      process.execPath,
      ["scripts/guide.mjs", command, dir, ...args],
      { encoding: "utf8" },
    );
  }
  try {
    const make = () => run("make", "stock", "count", "Count stock");
    expect(make().status).toBe(0);
    expect(make().status).not.toBe(0);
    writeFileSync(
      join(dir, "workflows.json"),
      JSON.stringify({ count: { guide: "stock", headings: ["Count stock"] } }),
    );
    expect(run("check", "--strict").stderr).toContain("Unfinished");
    writeFileSync(join(dir, "stock.md"), "## Count stock\nRecord the number.");
    expect(run("check", "--strict").status).toBe(0);
    expect(
      JSON.parse(run("build", "--strict").stdout).guides[0].body,
    ).toContain("Record the number.");
    writeFileSync(join(dir, "stock.md"), "## Wrong step\nRecord the number.");
    expect(run("check", "--strict").stderr).toContain("missing heading");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
