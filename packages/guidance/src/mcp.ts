import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { catalog, search, slug, type Catalog } from "./catalog.js";
// One connection per principal. The resolver must check current access on every request.
export function guidanceServer(
  resolve: () => Promise<Catalog>,
  helpUrl: string,
) {
  const base = new URL(helpUrl);
  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password
  )
    throw Error("Invalid Help Center URL");
  const server = new Server(
    { name: "suitemod-guidance", version: "0.1.0" },
    { capabilities: { tools: {} } },
  );
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: ["search", "fetch"].map((name, i) => {
      const key = i ? "id" : "query";
      return {
        name,
        description: i
          ? "Read one visible guide and checklist"
          : "Find up to ten visible guides",
        annotations: { readOnlyHint: true },
        inputSchema: {
          type: "object" as const,
          properties: { [key]: { type: "string" } },
          required: [key],
          additionalProperties: false,
        },
      };
    }),
  }));
  function response(value: unknown, isError = false) {
    return {
      content: [{ type: "text" as const, text: JSON.stringify(value) }],
      isError,
    };
  }
  function link(id: string) {
    const url = new URL(base);
    url.searchParams.set("guide", id);
    return url.href;
  }
  server.setRequestHandler(
    CallToolRequestSchema,
    async ({ params: { name, arguments: args } }) => {
      try {
        if (args && Object.keys(args).length === 1) {
          if (
            name === "search" &&
            typeof args.query === "string" &&
            args.query.trim()
          ) {
            const results = search(catalog(await resolve()).guides, args.query)
              .slice(0, 10)
              .map(({ id, title }) => ({ id, title, url: link(id) }));
            return response({ results });
          }
          if (name === "fetch" && slug(args.id)) {
            const g = catalog(await resolve()).guides.find(
              (g) => g.id === args.id,
            );
            if (g)
              return response({
                id: g.id,
                title: g.title,
                url: link(g.id),
                text: [g.body, ...g.steps.map((s) => "- " + s.text)].join("\n"),
              });
          }
        }
      } catch {
        /* Do not return policy or storage details. */
      }
      return response({ error: "Unavailable" }, true);
    },
  );
  return server;
}
