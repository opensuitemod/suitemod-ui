import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  copyFileSync,
  existsSync,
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

const adminIndex = process.argv.indexOf("--admin");
const admin = adminIndex === -1 ? null : resolve(process.argv[adminIndex + 1]);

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
const paths = packed.files.map((file) => file.path);
for (const name of [
  "lib/index.js",
  "lib/index.d.ts",
  "lib/mcp.js",
  "lib/catalog.js",
  "lib/style.css",
  "lib/style.css.d.ts",
  "scripts/guide.mjs",
  "LICENSE",
  "README.md",
  "docs/index.md",
  "docs/guidance.gif",
])
  assert(paths.includes(name), name);
for (const file of paths)
  assert(
    /^(lib\/[\w-]+(\.js|\.d\.ts|\.css(\.d\.ts)?)|docs\/(guidance\.gif|[\w-]+\.md)|scripts\/guide\.mjs|[A-Z-]+\.md|LICENSE|package.json)$/.test(
      file,
    ),
    file,
  );
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const versions = (names) =>
  Object.fromEntries(
    names.map((n) => [n, lock.packages["node_modules/" + n].version]),
  );
const dir = mkdtempSync(join(tmpdir(), "guidance-consumer-"));
function run(bin, ...args) {
  execFileSync(bin, args, { cwd: dir, stdio: "inherit" });
}
try {
  cpSync("example", dir, { recursive: true });
  copyFileSync(join(output, packed.filename), join(dir, packed.filename));
  const dependencies = {
    [packed.name]: "file:./" + packed.filename,
    ...versions(["react", "react-dom", "lucide-react"]),
  };
  const devDependencies = versions([
    "typescript",
    "vite",
    "@types/react",
    "@types/react-dom",
  ]);
  devDependencies["@fontsource-variable/inter"] = "5.3.2";
  if (admin) {
    cpSync("example/with-admin", dir, { recursive: true });
    copyFileSync(admin, join(dir, "admin.tgz"));
    Object.assign(dependencies, {
      "@suitemod/admin": "file:./admin.tgz",
    });
    Object.assign(devDependencies, {
      tailwindcss: "4.3.5",
      "@tailwindcss/vite": "4.3.5",
    });
  }
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      dependencies,
      devDependencies,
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
  run("npm", "ci", "--ignore-scripts", "--no-fund", "--no-audit");
  run("npm", "ls", "--depth=0");
  assert(!existsSync(join(dir, "node_modules/@modelcontextprotocol/sdk")));
  assert.equal(existsSync(join(dir, "node_modules/@suitemod/admin")), !!admin);
  run(
    "node",
    "--input-type=module",
    "-e",
    `import {Guidance,HelpCenter} from '@suitemod/guidance';import {catalog} from '@suitemod/guidance/catalog';import {readFileSync} from "node:fs";catalog(JSON.parse(readFileSync('public/help.json')))`,
  );
  run(
    "node_modules/.bin/suitemod-guidance",
    "make",
    "draft",
    "members",
    "people",
    "Review members",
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
    join(output, admin ? "admin-lock.json" : "consumer-lock.json"),
  );
  if (demo || process.argv.includes("--browser")) {
    const server = await preview({
      root: dir,
      configFile: false,
      base: demo ? "/" : "/demos/guidance/",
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
  // Only delete the temporary directory owned by this run.
  rmSync(dir, { recursive: true, force: true });
}
async function verifyBrowser(url) {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [],
      requests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => requests.push(request.url()));
    page.setDefaultTimeout(10000);
    async function scan() {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        result.violations.map((v) => [
          v.id,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]),
        [],
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await page.goto(url);
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Page help").waitFor();
    assert(
      !requests.some(
        (v) => v.includes("help.json") || v.includes("react-markdown"),
      ),
    );
    await page.getByLabel("Display name").fill("Noor Haddad");
    await button("Page help").click();
    await page.getByRole("heading", { name: "Add a team member" }).waitFor();
    await page.locator(".sg-copy strong").waitFor();
    await scan();
    // Refreshing the feed must never start a different tour without consent.
    await page.route(
      "**/help.json",
      async (route) => {
        const feed = JSON.parse(
          readFileSync("example/public/help.json", "utf8"),
        );
        Object.assign(feed.guides[0], {
          id: "other",
          title: "A different guide",
        });
        await route.fulfill({ json: feed });
      },
      { times: 1 },
    );
    await button("Start guided tour").click();
    await page.getByRole("heading", { name: "A different guide" }).waitFor();
    assert.equal(await page.locator(".sg-tour").count(), 0);
    await button("Close help").click();
    await button("Page help").click();
    await button("Start guided tour").click();
    await button("Next").click();
    await page.getByText("Enter a valid email address.").waitFor();
    assert(await button("Next").isDisabled());
    await page.getByLabel("Work email").fill("noor@example.test");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Resume tour/ }).click();
    await button("Next").click();
    await page
      .getByRole("combobox", { name: "Team", exact: true })
      .selectOption("Inventory");
    await page.getByRole("heading", { name: "Inventory team" }).waitFor();
    await button("Next").click();
    await page.getByText("Select the highlighted control.").waitFor();
    await button("Review").click();
    await page.getByText(/Noor Haddad · noor@example.test/).waitFor();
    assert.equal(await page.locator(".sg-tour").count(), 0);
    await page.setViewportSize({ width: 360, height: 740 });
    await button("Page help").click();
    await page.locator("dialog:modal .sg-copy strong").waitFor();
    await scan();
    const drawer = page.locator("dialog:modal");
    await drawer.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const input = drawer.getByRole("searchbox", { name: "Search guides" });
    assert((await input.boundingBox()).y >= 65);
    await input.fill("remote hire");
    await drawer.getByRole("button", { name: /Choose a location/ }).click();
    await drawer.getByRole("button", { name: "All guides" }).click();
    assert.equal(await input.inputValue(), "remote hire");
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("aria-label") === "Page help",
    );
    assert.equal(
      await page.getByLabel("Display name").inputValue(),
      "Noor Haddad",
    );
    await page.getByRole("link", { name: "Help center", exact: true }).click();
    await page.getByLabel("Search guides").fill("duplicate names");
    await page.getByRole("link", { name: /Check for duplicate/ }).click();
    await page
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    const guideSearch = page.getByRole("searchbox", { name: "Search guides" });
    const bookmark = page.url();
    await guideSearch.fill("remote hire");
    await page.getByRole("link", { name: /Choose a location/ }).waitFor();
    assert.equal(page.url(), bookmark);
    await guideSearch.clear();
    await page
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    await page
      .locator(".sg-path")
      .getByRole("button", { name: "Directory" })
      .click();
    await page.getByRole("link", { name: /Find a colleague/ }).waitFor();
    assert.equal(
      await page.getByRole("link", { name: /Choose a location/ }).count(),
      0,
    );
    await button("Back to guide").click();
    await page
      .getByRole("link", { name: /Next guide.*Find a colleague/ })
      .click();
    await page
      .getByRole("heading", { name: "Find a colleague by office" })
      .waitFor();
    await page.getByRole("link", { name: "All guides", exact: true }).click();
    await page.getByLabel("Filter by module").selectOption("Assignments");
    assert.equal(await page.locator(".sg-results a").count(), 2);
    await page.setViewportSize({ width: 1280, height: 600 });
    await page
      .locator(".sg-modules")
      .getByRole("button", { name: "All modules" })
      .click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => {
      const box = document
        .querySelector(".sg-query input")
        ?.getBoundingClientRect();
      return (
        window.scrollY > 0 &&
        box &&
        box.top >=
          (document.querySelector(".sm-header")?.getBoundingClientRect()
            .bottom ?? 0)
      );
    });
    await scan();
    const tree = page.getByRole("navigation", { name: "Browse guides" });
    const read = page.locator(".sg-reader");
    const views = page.getByRole("navigation", { name: "Help center layout" });
    async function checkAlignment(sidebar = false) {
      await page.setViewportSize({ width: 1920, height: 900 });
      const main = await page.locator("main").boundingBox();
      const center = await page
        .locator(".sg-center, .sg-updates")
        .boundingBox();
      if (!sidebar || !admin) {
        const left = center.x - main.x;
        const right = main.x + main.width - center.x - center.width;
        assert(Math.abs(left - right) < 1, "Center the reading column");
      } else {
        const inset = await page
          .locator("main")
          .evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
        assert.equal(center.x, main.x + inset);
      }
      if (!admin) return;
      const bar = await page.locator(".cw-resource-bar").boundingBox();
      assert.equal(bar.x, center.x);
      assert.equal(bar.width, center.width);
    }
    await checkAlignment();
    assert.equal(await tree.count(), 0);
    await views.getByRole("link", { name: "Sidebar" }).click();
    await read.getByRole("heading", { name: "Add a team member" }).waitFor();
    await checkAlignment(true);
    await tree
      .locator('a[aria-current="page"]')
      .getByText("Add a team member")
      .waitFor();
    const directory = tree.locator("summary").filter({ hasText: "Directory" });
    await directory.click();
    const duplicate = tree.getByRole("link", {
      name: "Check for duplicate names",
    });
    await duplicate.waitFor({ state: "hidden" });
    await directory.click();
    await duplicate.click();
    await read
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    assert.equal(await duplicate.getAttribute("aria-current"), "page");
    await page.reload();
    await read
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    await guideSearch.fill("remote hire");
    await read.getByRole("link", { name: /Choose a location/ }).waitFor();
    await guideSearch.clear();
    await read.getByRole("link", { name: /Next guide/ }).click();
    await read
      .getByRole("heading", { name: "Find a colleague by office" })
      .waitFor();
    assert.equal(new URL(page.url()).searchParams.get("layout"), "sidebar");
    await scan();
    await page.setViewportSize({ width: 360, height: 740 });
    const browse = button("Browse guides");
    await browse.click();
    await duplicate.waitFor();
    await duplicate.focus();
    await page.keyboard.press("Escape");
    assert.equal(await browse.getAttribute("aria-expanded"), "false");
    assert(await browse.evaluate((el) => el === document.activeElement));
    await browse.click();
    await scan();
    await duplicate.click();
    await read
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    await read.getByRole("link", { name: "All guides" }).click();
    await read.getByRole("heading", { name: "All guides" }).waitFor();
    await read.getByRole("link", { name: /Check for duplicate/ }).click();
    await views.getByRole("link", { name: "Standard" }).click();
    await page
      .getByRole("heading", { name: "Check for duplicate names" })
      .waitFor();
    assert.equal(await tree.count(), 0);
    await page.goto(url + "?page=help&layout=sidebar&guide=unavailable");
    await page.getByText("That guide is unavailable.").waitFor();
    assert.equal(await page.locator(".sg-copy").count(), 0);
    await page.goto(url + "?page=directory");
    await page.getByLabel("Search people").fill("noor@cedar.example");
    await page.getByText(/No matches/).waitFor();
    await button("Page help").click();
    await button("Start guided tour").click();
    await button("Next").click();
    await page.getByRole("link", { name: "New member" }).click();
    await page.getByText("Step 3 of 6").waitFor();
    assert.equal(new URL(page.url()).pathname, new URL(url).pathname);
    await page.keyboard.press("Escape");
    await page.getByLabel("Display name").fill("Maya Chen");
    await page.getByLabel("Work email").fill("maya@cedar.example");
    await button("Review").click();
    assert.equal(
      await page
        .getByLabel("Work email")
        .evaluate((el) => el.validity.customError),
      true,
    );
    await page.goto(url + "?page=updates");
    await page.getByText("See who is on the team").waitFor();
    await page.getByRole("heading", { name: "What’s new" }).waitFor();
    await checkAlignment();
    await scan();
    await page.setViewportSize({ width: 360, height: 740 });
    await scan();
    // A missing renderer chunk must leave text and form controls usable.
    await page.route("**/react-markdown-*.js", (route) => route.abort());
    await page.goto(url);
    const blocked = page.waitForEvent("requestfailed", (r) =>
      r.url().includes("react-markdown"),
    );
    await button("Page help").click();
    await blocked;
    await page
      .locator(".sg-copy")
      .getByText(/Use the name colleagues/)
      .waitFor();
    await button("Start guided tour").click();
    await page.locator(".sg-tour").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
