import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Search,
  FileText,
  Play,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import {
  articleUrl,
  createSearch,
  progressKey,
  type Guide,
  type Catalog,
} from "./catalog.js";
import { labels } from "./labels.js";
import { GuideSidebar } from "./guide-sidebar.js";
import { target } from "./tour.js";
import type { Options } from "./feed.js";
// A panel that never opens an article should not pay for the Markdown parser.
function Content({ body, helpUrl }: { body: string; helpUrl: string }) {
  // Render text immediately, then format as soon as the module resolves.
  // A failed chunk request leaves the article readable.
  const [renderer, setRenderer] = useState<typeof import("react-markdown")>();
  useEffect(() => {
    void import("react-markdown").then(setRenderer, () => {});
  }, []);
  const Markdown = renderer?.default;
  return (
    <div className="sg-copy">
      {Markdown ? (
        <Markdown
          skipHtml
          disallowedElements={["img"]}
          components={{
            a: ({ href, children }) => (
              <a
                href={
                  href?.startsWith("?guide=")
                    ? articleUrl(helpUrl, href.slice(7))
                    : href
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            ),
          }}
        >
          {body}
        </Markdown>
      ) : (
        <span>{body}</span>
      )}
    </div>
  );
}
function read(key: string): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}
export type Actions = {
  launch: (guide: Guide, index?: number) => void;
  highlight?: number;
  saved?: { choice?: string | null; query: string; group: string };
  remember: (v: {
    choice?: string | null;
    query: string;
    group: string;
  }) => void;
  clear: () => void;
};
function Checklist({
  guide,
  scope,
  locale,
  actions,
}: Pick<Options, "scope" | "locale"> & { guide: Guide; actions?: Actions }) {
  const key = progressKey(scope, guide);
  const [done, set] = useState(() => read(key));
  const { steps } = guide;
  const t = labels(locale);
  if (!steps.length) return null;
  return (
    <section className="sg-steps">
      <h3>
        {t("Checklist")}{" "}
        <span>
          {steps.filter((_, i) => done.includes(i)).length} / {steps.length}
        </span>
      </h3>
      {steps.map((s, i) => (
        <div key={i} className="sg-step">
          <label>
            <input
              type="checkbox"
              checked={done.includes(i)}
              onChange={() => {
                const next = done.includes(i)
                  ? done.filter((n) => n !== i)
                  : [...done, i];
                set(next);
                try {
                  localStorage.setItem(key, JSON.stringify(next));
                } catch {
                  /* Keep in memory. */
                }
              }}
            />
            {s.text}
          </label>
          {actions && target(s.target) && (
            <button
              data-sg-step={i}
              type="button"
              aria-pressed={actions.highlight === i}
              onClick={() => actions.launch(guide, i)}
            >
              {actions.highlight === i ? t("Hide highlight") : t("Show me")}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export type HelpLayout = "standard" | "sidebar";
export type CenterOptions = Options & {
  updates?: boolean;
  layout?: HelpLayout;
};
export function Library({
  scope,
  helpUrl,
  updates,
  layout = "standard",
  locale,
  data,
  context,
  actions,
}: CenterOptions & { data: Catalog; context?: string; actions?: Actions }) {
  const t = labels(locale);
  const [query, filter] = useState(actions?.saved?.query ?? "");
  const [group, select] = useState(actions?.saved?.group ?? "");
  const [choice, choose] = useState(() =>
    actions?.saved
      ? actions.saved.choice
      : context
        ? data.guides.find((g) => g.contexts.includes(context))?.id
        : new URLSearchParams(location.search).get("guide"),
  );
  useEffect(() => {
    actions?.remember({ query, group, choice });
  }, [actions, query, group, choice]);
  const search = useRef<HTMLInputElement>(null);
  const sidebar =
    layout === "sidebar" && !context && !updates && data.guides.length > 0;
  // An omitted guide opens the first article in the sidebar layout. An
  // explicit empty guide opens the index. Unknown IDs never select a fallback.
  const selected =
    sidebar && choice === null
      ? data.guides[0]
      : data.guides.find((g) => g.id === choice);
  // Full-page search temporarily replaces the article. Clearing the field
  // restores the bookmarked guide without rewriting the host's history.
  const inArticle = !context && !!selected;
  const filtering = !!query.trim() || !!group;
  const guide = inArticle && filtering ? undefined : selected;
  function resetScroll() {
    const panel = search.current?.closest(".sg-panel");
    if (panel) {
      panel.scrollTop = 0;
      return;
    }
    const center = search.current?.closest(".sg-center");
    if (center && center.getBoundingClientRect().top < 0)
      center.scrollIntoView({ block: "start" });
  }
  function browse(id: string | null) {
    actions?.clear();
    choose(id);
    resetScroll();
    if (!id) search.current?.focus({ preventScroll: true });
  }
  const lookup = useMemo(() => createSearch(data.guides), [data.guides]);
  const browsing = !guide && !updates;
  // Use the same order for the index and the previous/next guide links.
  const { sections, groups, ordered } = useMemo(() => {
    const sections = new Map<string, Guide[]>();
    if (!updates)
      for (const item of data.guides) {
        const key = item.module ?? "";
        const list = sections.get(key) ?? [];
        list.push(item);
        sections.set(key, list);
      }
    return {
      sections,
      groups: [...sections.keys()].filter(Boolean),
      ordered: [...sections.values()].flat(),
    };
  }, [data.guides, updates]);
  // Preserve relevance order across modules when searching.
  const matches = browsing && filtering ? lookup(query, group) : [];
  const results = filtering
    ? new Map<string, Guide[]>(matches.length ? [["", matches]] : [])
    : sections;
  const GroupHeading = context ? "h3" : "h2";
  const Heading = context ? "h2" : "h1";
  useEffect(() => {
    if (!updates) return;
    const id = location.hash.slice(1);
    if (data.releases?.some((r) => r.id === id))
      document.getElementById(id)?.scrollIntoView();
  }, [updates, data]);
  if (updates)
    return (
      <>
        {data.releases?.map((r) => (
          <article key={r.id} className="sg-release" id={r.id}>
            <time dateTime={r.date}>
              {new Intl.DateTimeFormat(locale === "es" ? "es" : "en", {
                dateStyle: "long",
                timeZone: "UTC",
              }).format(new Date(r.date))}
            </time>
            <div>
              <small>{r.module}</small>
              <h2>{r.title}</h2>
              <Content helpUrl={helpUrl} body={r.body} />
            </div>
          </article>
        ))}
        {data.updates ? (
          <div className="sg-archive">
            {!!data.releases?.length && <h2>{t("Earlier updates")}</h2>}
            <Content helpUrl={helpUrl} body={data.updates} />
          </div>
        ) : (
          !data.releases?.length && <p>{t("No updates yet.")}</p>
        )}
      </>
    );
  const active = guide && context && guide.contexts.includes(context);
  const index = inArticle && guide ? ordered.indexOf(guide) : -1;
  const previous = ordered[index - 1];
  const next = ordered[index + 1];
  const showModules = groups.length > 1 && !inArticle && !guide;
  const tabs = !context && groups.length <= 4;
  const searchBar = (
    <search className="sg-search">
      {sidebar && (
        <span className="sg-book">
          <BookOpen size={20} aria-hidden />
          {t("Help center")}
        </span>
      )}
      <div className="sg-query">
        <Search size={17} aria-hidden="true" />
        <input
          ref={search}
          type="search"
          aria-label={t("Search guides")}
          placeholder={t("Search guides")}
          value={context && guide ? "" : query}
          onChange={(e) => {
            filter(e.target.value);
            if (context && choice) {
              actions?.clear();
              choose(null);
            }
            resetScroll();
          }}
        />
      </div>
    </search>
  );
  const content = (
    <>
      {sidebar && !selected && <h1 className="sg-title">{t("All guides")}</h1>}
      {showModules && (
        <nav
          className={tabs ? "sg-modules sg-switchable" : "sg-modules"}
          aria-label={t("All modules")}
        >
          <select
            value={group}
            onChange={(e) => select(e.target.value)}
            aria-label={t("Filter by module")}
          >
            <option value="">{t("All modules")}</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          {tabs && (
            <div>
              {["", ...groups].map((g) => (
                <button
                  type="button"
                  key={g}
                  aria-pressed={group === g}
                  onClick={() => select(g)}
                >
                  {g || t("All modules")}
                </button>
              ))}
            </div>
          )}
        </nav>
      )}
      {guide ? (
        <>
          <div className="sg-path">
            {context ? (
              <button type="button" onClick={() => browse(null)}>
                <ArrowLeft size={16} aria-hidden />
                {t("All guides")}
              </button>
            ) : (
              <a href={sidebar ? articleUrl(helpUrl, "") : helpUrl}>
                <ArrowLeft size={16} aria-hidden />
                {t("All guides")}
              </a>
            )}
            {guide.module && (
              <>
                <ChevronRight size={14} aria-hidden />
                <button
                  type="button"
                  onClick={() => {
                    select(guide.module ?? "");
                    filter("");
                    if (context) browse(null);
                    else search.current?.focus({ preventScroll: true });
                  }}
                >
                  {guide.module}
                </button>
              </>
            )}
          </div>
          <Heading>{guide.title}</Heading>
          {guide.audiences && <small>{guide.audiences.join(" · ")}</small>}
          {guide.updatedOn && (
            <small>
              {t("Updated")}{" "}
              <time dateTime={guide.updatedOn}>{guide.updatedOn}</time>
            </small>
          )}
          {active && actions && guide.tours?.[context] && (
            <button
              type="button"
              className="sg-primary"
              onClick={() => actions.launch(guide)}
            >
              <Play size={15} />
              {t("Start guided tour")}
            </button>
          )}
          <Content helpUrl={helpUrl} body={guide.body} />
          {guide.action && (
            <a
              className="sg-external"
              href={guide.action.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {guide.action.label}
              <ExternalLink size={14} />
            </a>
          )}
          <Checklist
            key={progressKey(scope, guide)}
            guide={guide}
            scope={scope}
            locale={locale}
            actions={active ? actions : undefined}
          />
          {inArticle && (previous || next) && (
            <nav className="sg-adjacent" aria-label={t("Guide navigation")}>
              {previous && (
                <a href={articleUrl(helpUrl, previous.id)} rel="prev">
                  <small>
                    <ArrowLeft size={15} aria-hidden />
                    {t("Previous guide")}
                  </small>
                  {previous.title}
                </a>
              )}
              {next && (
                <a href={articleUrl(helpUrl, next.id)} rel="next">
                  <small>
                    {t("Next guide")}
                    <ArrowRight size={15} aria-hidden />
                  </small>
                  {next.title}
                </a>
              )}
            </nav>
          )}
        </>
      ) : (
        <>
          {(context || inArticle) && (
            <Heading>{inArticle && group ? group : t("Help center")}</Heading>
          )}
          {inArticle && (
            <div className="sg-path">
              <button
                type="button"
                onClick={() => {
                  filter("");
                  select("");
                  resetScroll();
                  search.current?.focus({ preventScroll: true });
                }}
              >
                <ArrowLeft size={16} aria-hidden />
                {t("Back to guide")}
              </button>
            </div>
          )}
          {choice && !selected && (
            <output>{t("That guide is unavailable.")}</output>
          )}
          {Array.from(results, ([category, items]) => (
            <div className="sg-group" key={category}>
              {category && <GroupHeading>{category}</GroupHeading>}
              <div className="sg-results">
                {items.map((g) => {
                  const title = (
                    <>
                      <FileText size={17} aria-hidden="true" />
                      <span>
                        {!!query.trim() && !group && g.module && (
                          <small>{g.module}</small>
                        )}
                        {g.title}
                        {g.summary && <small>{g.summary}</small>}
                      </span>
                      <ChevronRight size={16} />
                    </>
                  );
                  return context ? (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => browse(g.id)}
                    >
                      {title}
                    </button>
                  ) : (
                    <a key={g.id} href={articleUrl(helpUrl, g.id)}>
                      {title}
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
          {!results.size && (
            <output>{t("No guides match your search.")}</output>
          )}
        </>
      )}
      {context && (
        <a
          className="sg-external"
          href={guide ? articleUrl(helpUrl, guide.id) : helpUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("Open in Help center")} <ExternalLink size={14} />
        </a>
      )}
    </>
  );

  if (sidebar)
    return (
      <>
        {searchBar}
        <div className="sg-columns">
          <GuideSidebar
            sections={sections}
            current={guide}
            locale={locale}
            helpUrl={helpUrl}
          />
          <div className="sg-reader">{content}</div>
        </div>
      </>
    );
  return (
    <>
      {!context && !selected && (
        <h1 className="sm-page-heading">
          <BookOpen size={26} aria-hidden />
          {t("Help center")}
        </h1>
      )}
      {searchBar}
      {content}
    </>
  );
}
