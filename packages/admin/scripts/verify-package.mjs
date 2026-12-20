import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { preview } from "vite";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const demo = process.argv.includes("--demo");
const buildDemo = process.argv.includes("--static");
const output = resolve(demo || buildDemo ? "dist/demo-build" : "dist/release");
mkdirSync(output, { recursive: true });
const [packed] = JSON.parse(
  execFileSync(
    "npm",
    ["pack", "--ignore-scripts", "--json", "--pack-destination", output],
    { encoding: "utf8" },
  ),
);
const paths = packed.files.map((f) => f.path);
for (const mandatory of [
  "lib/index.js",
  "lib/guidance.js",
  "lib/guidance.d.ts",
  "lib/index.d.ts",
  "lib/style.css",
  "lib/style.css.d.ts",
  "LICENSE",
  "SHADCN-LICENSE.md",
  "docs/index.md",
  "docs/admin.gif",
])
  assert(paths.includes(mandatory), mandatory);
for (const file of paths)
  assert(
    /^(lib\/(ui\/)?[\w-]+(\.js|\.d\.ts|\.css(\.d\.ts)?)|docs\/(index\.md|admin\.gif|[\w-]+\.png)|[A-Z-]+\.md|LICENSE|package.json)$/.test(
      file,
    ),
    file,
  );
const dir = mkdtempSync(join(tmpdir(), "suitemod-admin-"));
const run = (bin, ...args) =>
  execFileSync(bin, args, { cwd: dir, stdio: "inherit" });
const browserCheck = process.argv.includes("--browser");

const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const versions = (names) =>
  Object.fromEntries(
    names.map((name) => [name, lock.packages["node_modules/" + name].version]),
  );
try {
  cpSync("example", dir, { recursive: true });
  mkdirSync(join(dir, "public"), { recursive: true });
  copyFileSync(join(output, packed.filename), join(dir, packed.filename));
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies: {
        [packed.name]: "file:./" + packed.filename,
        ...versions(["react", "react-dom", "lucide-react"]),
      },
      devDependencies: {
        "@fontsource-variable/inter": "5.3.2",
        ...versions([
          "@types/react",
          "@types/react-dom",
          "typescript",
          "tailwindcss",
          "@tailwindcss/vite",
          "@vitejs/plugin-react",
          "vite",
        ]),
      },
    }),
  );
  run(
    "npm",
    "install",
    "--package-lock-only",
    "--ignore-scripts",
    "--no-fund",
    "--no-audit",
  );
  run("npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund");
  run("npm", "ls", "--depth=0");
  run(
    "node",
    "--input-type=module",
    "-e",
    `import {AdminShell,compose,Button,Input,DataTable,PageFinder,Inspector,ApplicationSwitcher,RowActions} from '@suitemod/admin';if(compose([]).size!==0)throw Error("Unexpected resources")`,
  );
  run("node_modules/.bin/tsc", "--noEmit");
  copyFileSync(
    join(dir, "node_modules/@fontsource-variable/inter/LICENSE"),
    join(dir, "public/inter-license.txt"),
  );
  run("node_modules/.bin/vite", "build", "--base", "./");
  if (buildDemo) {
    const folder = resolve("dist/demo");
    cpSync(join(dir, "dist"), folder, { recursive: true });
    console.log("Static demo built in " + folder);
  }
  copyFileSync(
    join(dir, "package-lock.json"),
    join(output, "consumer-lock.json"),
  );
  if (browserCheck || demo) {
    const server = await preview({
      root: dir,
      configFile: false,
      base: demo ? "/" : "/demos/admin/",
      preview: { host: "127.0.0.1", port: 0 },
    });
    try {
      const url = server.resolvedUrls.local[0];
      if (demo) {
        console.log("Open " + url + " and press Ctrl+C to close the example.");
        await new Promise((done) => {
          process.once("SIGINT", done);
          process.once("SIGTERM", done);
        });
      } else await verifyBrowser(url);
    } finally {
      await server.close();
    }
  }
  console.log("Verified " + packed.filename + " (" + packed.size + " bytes)");
} finally {
  // Only remove the disposable install created by this invocation.
  rmSync(dir, { recursive: true, force: true });
}

async function verifyBrowser(url) {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const link = (name) => page.getByRole("link", { name, exact: true });
    const search = page.getByRole("searchbox", { name: "Search people" });
    await button("Next page").click();
    await page.getByText("Ravi Patel").waitFor();
    await button("Previous page").click();
    await page.getByRole("combobox", { name: "Rows" }).selectOption("25");
    await page.getByText("Ravi Patel").waitFor();
    assert.equal(await button("Next page").count(), 0);
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog").getByRole("searchbox").fill("People");
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(new URL(page.url()).hash, "#people");
    await search.fill("Avery");
    const profile = link("View profile").first();
    await profile.click();
    await page
      .getByRole("dialog")
      .getByText("Operations", { exact: true })
      .waitFor();
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () =>
        document.activeElement?.getAttribute("aria-label") === "View profile",
    );
    await link("Edit Avery Morgan").click();
    await page.getByLabel("Job title").fill("Operations manager");
    await button("Save changes").click();
    await page.getByRole("dialog").getByText("Operations manager").waitFor();
    await page.keyboard.press("Escape");
    await button("More actions for Avery Morgan").click();
    await page.getByRole("menuitem", { name: "Star person" }).click();
    await link("Starred").click();
    await page.getByText("Avery Morgan").waitFor();
    await link("Teams").click();
    await page.getByRole("link", { name: /Purchasing/ }).click();
    await page.getByText("Maya Chen").waitFor();
    await profile.click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(await page.locator("tbody tr").count(), 3);
    await link("People").click();
    await link("New person").click();
    await page.getByLabel("Full name").fill("Noor Haddad");
    await page.getByLabel("Work email").fill("noor@cedar.example");
    await page.getByLabel("Job title").fill("Buyer");
    await button("Add person").click();
    await page.getByRole("heading", { name: "Noor Haddad" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.locator("tbody").getByText("Noor Haddad").waitFor();
    await page.getByRole("button", { name: "Use dark theme" }).click();
    await page.reload();
    await page.getByRole("button", { name: "Use light theme" }).waitFor();
    await page.setViewportSize({ width: 320, height: 700 });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "People" })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    assert.equal((await profile.boundingBox()).width, 44);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      scan.violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
      [],
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
