# Author and verify module help

Use the CLI in a trusted authoring checkout. Keep drafts, workflow inventories and unrestricted catalogs off public routes.

## Generate a guide

From an application with the local package installed, run

```sh
npx --no-install suitemod-guidance make help profile users/create "Create a profile"
```

The command writes a Markdown draft and registers its context in guides.json. Replace the draft with instructions. Keep the heading **Create a profile** and write a separate help/workflows.json file.

```json
{"users/create":{"guide":"profile","headings":["Create a profile"]}}
```

```sh
npx --no-install suitemod-guidance check help --strict
npx --no-install suitemod-guidance build help --strict > private-catalog.json
```

Check the build exit code before using its output. The scanner also accepts inline Markdown in body. It checks declared workflows, heading presence, duplicate matches, unreadable drafts, missing or circular tour destinations and dated releases. Strict mode rejects undeclared contexts and empty heading expectations. It does not discover framework routes or assess accuracy. Compare the expected contexts with real routes in your host tests.

## Assemble authorized modules

A server can use `visibleCatalog` from `@suitemod/guidance/catalog` with a fresh actor and an array of providers. Each provider implements visible, load, guide, step and release. Filter a whole module before loading it, then check each article, checklist step and release. Use synchronous policies that return an explicit boolean. A withheld tour step hides that page’s walkthrough and all starts that lead to it. Independent tours remain available. Use `completeTours(tours)` to keep only routes that reach a final step after filtering. An independent Rust host can serve the same [JSON shape](index.md#serve-the-catalog) using its own policies.

```ts
import {visibleCatalog, type Provider, type Catalog} from "@suitemod/guidance/catalog";

type Reader = { canRead: boolean; canReview: boolean };
export function feed(actor: Reader, content: Catalog) {
  const module: Provider<Reader> = {
    visible: user => user.canRead,
    load: () => content,
    guide: (user, guide) => guide.id !== "review" || user.canReview,
    step: (user, _, step) => step.target !== "review" || user.canReview,
    release: user => user.canReview,
  };
  return visibleCatalog(actor, [module]);
}
```

## Release notes and notification delivery

Add releases.json beside guides.json. Use one stable ID per announcement across all modules in a panel.

```json
[{"id":"new-profile","module":"Users","date":"2026-12-20","title":"Profile setup","body":"Try the new guided tour."}]
```

The feed renders newest first. Keep older Markdown notes in updates if needed. To notify readers, recheck access on a selected route and persist the latest visible release ID once per recipient and panel. Include tenant scope for tenant-specific feeds. The Platform example uses an atomic PostgreSQL insert on the administration dashboard. Link to the updates page with the release ID as its fragment. The React library never writes to the host database.

## Optional read-only MCP

Install the optional peer `@modelcontextprotocol/sdk@^1.32.3` in a Node server. Create a separate server per authenticated connection. Supply a trusted absolute URL and a function that checks the reader’s current access on every call.

```ts
import {guidanceServer} from "@suitemod/guidance/mcp";
import type {Catalog} from "@suitemod/guidance/catalog";

export function forReader(resolve: () => Promise<Catalog>) {
  return guidanceServer(resolve, "https://example.test/office/help");
}
```

Connect the returned server to your authenticated SDK transport. The library opens no listener. The only tools are search with a query and fetch with an ID. Search returns up to ten visible sources. Fetch returns Markdown, visible checklist text and a citation URL. Revoke access and repeat both calls. Never use the scanner output as the resolver. Clients may retain previously authorized responses.
