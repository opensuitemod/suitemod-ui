import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const demo = process.argv[2] === "demo";
const admin = JSON.parse(readFileSync("packages/admin/package.json", "utf8"));
const archive = resolve(
  "packages/admin/dist/release",
  `suitemod-admin-${admin.version}.tgz`,
);

function run(pkg, script, ...args) {
  execFileSync("npm", ["run", script, "--", ...args], {
    cwd: resolve("packages", pkg),
    stdio: "inherit",
  });
}

run("admin", "check:package", ...(demo ? [] : ["--browser"]));
if (!demo) run("guidance", "check:package", "--browser");
run(
  "guidance",
  demo ? "demo" : "check:package",
  ...(demo ? [] : ["--browser"]),
  "--admin",
  archive,
);
