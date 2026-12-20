import { it, expect } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { guidanceServer } from "./mcp.js";
import { visibleCatalog, type Provider } from "./catalog.js";

const provider: Provider<number> = {
  visible: (actor) => actor > 0,
  guide: (actor) => actor > 1,
  step: (actor) => actor > 2,
  release: (actor) => actor > 3,
  load: () => ({
    guides: [
      {
        id: "entry",
        title: "Count stock",
        body: "Verify each shelf",
        contexts: ["count"],
        steps: [{ text: "Warehouse cost", target: "cost" }],
      },
    ],
    releases: [
      {
        id: "news",
        date: "2026-09-20",
        module: "Stock",
        title: "New costs",
        body: "Count first",
      },
    ],
  }),
};
it("filters modules, guides, steps and releases before delivery", () => {
  expect(
    visibleCatalog(0, [
      {
        ...provider,
        load: () => {
          throw Error();
        },
      },
    ]).guides,
  ).toEqual([]);
  expect(visibleCatalog(1, [provider]).guides).toEqual([]);
  expect(visibleCatalog(2, [provider]).guides[0].steps).toEqual([]);
  expect(visibleCatalog(3, [provider]).releases).toEqual([]);
  expect(visibleCatalog(4, [provider]).releases).toHaveLength(1);
});
it("exposes only read tools and rechecks access on every MCP call", async () => {
  let actor = 3;
  const server = guidanceServer(
    async () => visibleCatalog(actor, [provider]),
    "https://example.test/help",
  );
  const client = new Client({ name: "fixture", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  await client.connect(b);
  try {
    expect((await client.listTools()).tools.map((t) => t.name)).toEqual([
      "search",
      "fetch",
    ]);
    const search = () =>
      client.callTool({ name: "search", arguments: { query: "shelf stock" } });
    const fetch = () =>
      client.callTool({ name: "fetch", arguments: { id: "entry" } });
    expect(JSON.stringify(await search())).toContain("help?guide=entry");
    expect(JSON.stringify(await fetch())).toContain("Warehouse cost");
    actor = 2;
    expect(JSON.stringify(await fetch())).not.toContain("Warehouse cost");
    actor = 0;
    expect(JSON.stringify(await search())).not.toContain("Count stock");
    expect((await fetch()).isError).toBe(true);
  } finally {
    await client.close();
    await server.close();
  }
});
it("requires explicit policy approval even for untyped consumers", () => {
  const invalid = (() => "pending") as unknown as () => boolean;
  expect(visibleCatalog(4, [{ ...provider, visible: invalid }]).guides).toEqual(
    [],
  );
  expect(visibleCatalog(4, [{ ...provider, guide: invalid }]).guides).toEqual(
    [],
  );
  const data = visibleCatalog(4, [
    { ...provider, step: invalid, release: invalid },
  ]);
  expect(data.guides[0].steps).toEqual([]);
  expect(data.releases).toEqual([]);
});

it("hides paths to withheld steps and cycles without hiding independent tours", () => {
  const hop = (nextContext: string) => [
    { target: "go", text: "Open", advanceOn: "click" as const, nextContext },
  ];
  const independent = [{ target: "title", text: "Read" }];
  const module: Provider<number> = {
    ...provider,
    load: (actor) => ({
      guides: [
        {
          ...provider.load(actor).guides[0],
          contexts: ["start", "via", "cost", "independent", "cycle", "loop"],
          tours: {
            start: hop("via"),
            via: hop("cost"),
            cost: [{ target: "cost", text: "Look" }],
            independent,
            cycle: hop("loop"),
            loop: hop("cycle"),
          },
        },
      ],
    }),
    step: (actor, _, s) => s.target !== "cost" || actor > 2,
  };
  expect(visibleCatalog(2, [module]).guides[0].tours).toEqual({ independent });
  expect(
    Object.keys(visibleCatalog(3, [module]).guides[0].tours ?? {}),
  ).toEqual(["start", "via", "cost", "independent"]);
});
