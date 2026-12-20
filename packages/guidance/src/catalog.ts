export type Step = { target: string; text: string };
export type TourStep = Step & {
  advanceOn?: "valid" | "change" | "click";
  nextContext?: string;
};
export type Guide = {
  id: string;
  title: string;
  body: string;
  contexts: string[];
  steps: Step[];
  module?: string;
  summary?: string;
  audiences?: string[];
  updatedOn?: string;
  sort?: number;
  action?: { href: string; label: string };
  tours?: Record<string, TourStep[]>;
};
export type Release = {
  id: string;
  title: string;
  body: string;
  date: string;
  module: string;
};
export type Catalog = {
  guides: Guide[];
  updates: string;
  releases?: Release[];
  moduleOrder?: string[];
};
const text = (value: unknown): value is string =>
  typeof value === "string" && !!value.trim();
export const slug = (id: unknown): id is string =>
  text(id) && /^[a-z][a-z0-9-]*$/.test(id);
const unique = (ids: string[]) => new Set(ids).size === ids.length;
function step(s: Step) {
  return (
    !!s && text(s.text) && text(s.target) && /^[a-zA-Z][\w.:-]*$/.test(s.target)
  );
}
function date(value: unknown) {
  return (
    text(value) &&
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  );
}
function action(link: Guide["action"]) {
  return (
    !!link &&
    text(link.label) &&
    text(link.href) &&
    /^\/(?![/\\])[^\s\\]*$/.test(link.href) &&
    new URL(link.href, "https://example.test").origin === "https://example.test"
  );
}
function isGuide(g: Guide) {
  return (
    !!g &&
    typeof g === "object" &&
    (g.audiences === undefined ||
      (Array.isArray(g.audiences) && g.audiences.every(text))) &&
    (g.sort === undefined || Number.isSafeInteger(g.sort)) &&
    (g.updatedOn === undefined || date(g.updatedOn)) &&
    (g.action === undefined || action(g.action)) &&
    slug(g.id) &&
    text(g.title) &&
    text(g.body) &&
    (g.summary === undefined || text(g.summary)) &&
    (!("module" in g) || text(g.module)) &&
    Array.isArray(g.contexts) &&
    g.contexts.every(text) &&
    Array.isArray(g.steps) &&
    g.steps.every(step) &&
    (g.tours === undefined ||
      (!!g.tours &&
        typeof g.tours === "object" &&
        !Array.isArray(g.tours) &&
        Object.entries(g.tours).every(
          ([key, steps]) =>
            g.contexts.includes(key) &&
            Array.isArray(steps) &&
            steps.length > 0 &&
            steps.every(
              (s, i) =>
                step(s) &&
                (s.advanceOn === undefined ||
                  ["click", "valid", "change"].includes(s.advanceOn)) &&
                (s.nextContext === undefined ||
                  (text(s.nextContext) &&
                    i === steps.length - 1 &&
                    s.advanceOn === "click")),
            ),
        )))
  );
}
function release(r: Release) {
  return (
    !!r &&
    slug(r.id) &&
    text(r.module) &&
    text(r.title) &&
    text(r.body) &&
    date(r.date)
  );
}
export function catalog(input: unknown): Catalog {
  const data = input as Catalog;
  if (
    !data ||
    (data.moduleOrder !== undefined &&
      (!Array.isArray(data.moduleOrder) ||
        !data.moduleOrder.every(text) ||
        !unique(data.moduleOrder))) ||
    !Array.isArray(data.guides) ||
    !data.guides.every(isGuide) ||
    typeof data.updates !== "string" ||
    !unique(data.guides.map((g) => g.id)) ||
    !unique(data.guides.flatMap((g) => g.contexts)) ||
    (data.releases !== undefined &&
      (!Array.isArray(data.releases) ||
        !data.releases.every(release) ||
        !unique(data.releases.map((r) => r.id))))
  )
    throw Error("Invalid guide catalog");
  const order = data.moduleOrder ?? [];
  const rank = (g: Guide) => {
    const index = order.indexOf(g.module ?? "");
    return index === -1 ? order.length : index;
  };
  return {
    moduleOrder: data.moduleOrder,
    guides: data.guides
      .slice()
      .sort(
        (a, b) =>
          rank(a) - rank(b) ||
          (a.sort ?? 0) - (b.sort ?? 0) ||
          a.title.localeCompare(b.title),
      ),
    updates: data.updates,
    releases: data.releases
      ?.slice()
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
  };
}
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// Build at most once per authorized snapshot, and only for nonempty queries.
export function createSearch(guides: Guide[]) {
  let index: { guide: Guide; fields: string[] }[] | undefined;
  return (query: string, module = "") => {
    const terms = normalize(query).trim();
    if (!terms)
      return module
        ? guides.filter((g) => g.module === module)
        : guides.slice();
    const words = terms.split(/\s+/);
    index ??= guides.map((guide) => ({
      guide,
      fields: [
        guide.title,
        [
          guide.module,
          guide.summary,
          ...(guide.audiences ?? []),
          ...guide.steps.map((s) => s.text),
        ].join(" "),
        guide.body,
      ].map(normalize),
    }));
    const buckets: Guide[][] = [[], [], []];
    for (const { guide, fields } of index) {
      if (module && guide.module !== module) continue;
      let rank = 0;
      for (const word of words) {
        const pos = fields.findIndex((field) => field.includes(word));
        if (pos < 0) {
          rank = -1;
          break;
        }
        rank = Math.max(rank, pos);
      }
      if (rank >= 0) buckets[rank].push(guide);
    }
    return buckets[0].concat(buckets[1], buckets[2]);
  };
}
export function search(guides: Guide[], query: string) {
  return createSearch(guides)(query);
}
export function articleUrl(base: string, id: string) {
  const hash = base.indexOf("#");
  const fragment = hash < 0 ? "" : base.slice(hash);
  const [path, ...parts] = (hash < 0 ? base : base.slice(0, hash)).split("?");
  const params = new URLSearchParams(parts.join("?"));
  params.set("guide", id);
  return path + "?" + params.toString() + fragment;
}
export function progressKey(scope: string, guide: Guide) {
  return JSON.stringify([
    "guidance",
    scope,
    guide.id,
    guide.steps.map((s) => s.target),
  ]);
}
export type Provider<Actor> = {
  visible: (actor: Actor) => boolean;
  load: (actor: Actor) => { guides: Guide[]; releases?: Release[] };
  guide: (actor: Actor, g: Guide) => boolean;
  action?: (actor: Actor, g: Guide) => boolean;
  step: (actor: Actor, g: Guide, s: Step) => boolean;
  release: (actor: Actor, r: Release) => boolean;
};
// A permitted start still needs a complete route. Memoize shared suffixes
// and discard cycles without affecting unrelated tours in the same guide.
export function completeTours(tours: Record<string, TourStep[]>) {
  const paths = new Map(Object.entries(tours));
  const complete = new Map<string, boolean>();
  for (const start of paths.keys()) {
    const visited = new Set<string>();
    let page: string | undefined = start;
    while (
      page &&
      paths.has(page) &&
      !visited.has(page) &&
      !complete.has(page)
    ) {
      visited.add(page);
      page = paths.get(page)?.at(-1)?.nextContext;
    }
    const ok = page === undefined || complete.get(page) === true;
    for (const key of visited) complete.set(key, ok);
  }
  return Object.fromEntries([...paths].filter(([key]) => complete.get(key)));
}

// Server only. Take a freshly authorized actor on every call, including MCP.
export function visibleCatalog<A>(actor: A, providers: Provider<A>[]) {
  const guides: Guide[] = [],
    releases: Release[] = [];
  for (const p of providers) {
    if (p.visible(actor) !== true) continue;
    const group = p.load(actor);
    for (const g of group.guides) {
      if (p.guide(actor, g) !== true) continue;
      const allowed = (s: Step) => p.step(actor, g, s) === true;
      // A restricted prerequisite invalidates the tour, never skip it.
      const tours = Object.fromEntries(
        Object.entries(g.tours ?? {}).filter(([, steps]) =>
          steps.every(allowed),
        ),
      );
      guides.push({
        ...g,
        action: p.action?.(actor, g) === true ? g.action : undefined,
        steps: g.steps.filter(allowed),
        tours: completeTours(tours),
      });
    }
    releases.push(
      ...(group.releases ?? []).filter((r) => p.release(actor, r) === true),
    );
  }
  return catalog({ guides, releases, updates: "" });
}

// Resolve host patterns against an explicit list of registered screens before authorization.
export function expandContexts(patterns: string[], screens: string[]) {
  return screens.filter((screen) =>
    patterns.some((pattern) =>
      pattern.endsWith("*")
        ? screen.startsWith(pattern.slice(0, -1))
        : pattern === screen,
    ),
  );
}
