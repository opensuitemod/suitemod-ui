import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, X, Minus } from "lucide-react";
import { labels } from "./labels.js";
import { useFeed, Status, type Options } from "./feed.js";
import { Library, type Actions } from "./library.js";
import type { Guide } from "./catalog.js";
import {
  progress,
  type Handoff,
  Tour,
  Resume,
  continuation,
  target,
  required,
  type Position,
} from "./tour.js";
type PageOptions = Options & { context: string };
export function Guidance(props: PageOptions) {
  return <Launcher key={JSON.stringify(props)} {...props} />;
}
type Mode = "minimized" | "closed" | "panel" | "tour" | "preview" | "paused";
function Launcher(props: PageOptions) {
  const { scope, locale, endpoint, context } = props;
  const t = labels(locale);
  const { refresh, data, stop } = useFeed(endpoint);
  const [mode, display] = useState<Mode>("closed");
  const [pos, locate] = useState<Position>();
  const [highlight, point] = useState<number>();
  const [loading, load] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const scroll = useRef(0);
  const [saved, setSaved] = useState<Actions["saved"]>(undefined);
  const remembered = useRef<Actions["saved"]>(undefined);
  const restore = useRef<number | undefined>(undefined);
  const guide =
    data && data !== "error"
      ? data.guides.find((g) => g.id === pos?.guide)
      : undefined;
  const steps = guide?.tours?.[context];
  const close = useCallback(() => {
    stop();
    setSaved(undefined);
    restore.current = undefined;
    point(undefined);
    display("closed");
    requestAnimationFrame(() => button.current?.focus());
  }, [stop, display, point, setSaved]);
  const open = useCallback(
    async (start?: string, position?: Position, handoff?: Handoff) => {
      point(undefined);
      load(true);
      if (!handoff) display("panel");
      const result = await refresh();
      if (!result) return;
      load(false);
      const g = result.guides.find((g) => g.contexts.includes(context));
      if (
        handoff &&
        (handoff.guide !== g?.id ||
          progress(g, handoff.start, context).offset <= 0)
      )
        return;
      const tour = g?.tours?.[context];
      const index = position?.index ?? 0;
      if (
        !g ||
        !tour ||
        start !== g.id ||
        !tour[index] ||
        (position &&
          (position.guide !== g.id ||
            progress(g, position.start, context).offset < 0 ||
            position.name !== tour[index].target ||
            !target(position.name)))
      )
        return;
      const i = required(tour, index);
      locate({
        guide: g.id,
        start: position?.start ?? handoff?.start ?? context,
        index: i,
        name: tour[i].target,
      });
      display("tour");
    },
    [refresh, context, display, locate, point, load],
  );
  const pending = useRef<Handoff | false | null>(null);
  useEffect(() => {
    pending.current ??= continuation(scope, context);
    if (pending.current)
      void open(pending.current.guide, undefined, pending.current);
  }, [scope, context, open]);
  useEffect(() => {
    if (mode !== "paused" || !pos) return;
    const dialog = target(pos.name)?.closest("dialog[open]");
    if (!dialog) return;
    dialog.addEventListener("close", close);
    return () => dialog.removeEventListener("close", close);
  }, [mode, pos, close]);
  const shown = mode === "panel";
  useEffect(() => {
    const el = panel.current;
    if (!shown || !el) return;
    const media = matchMedia("(max-width: 1099px)");
    function layout() {
      if (!el) return;
      el.close();
      if (media.matches) {
        el.showModal();
        point(undefined);
      } else el.show();
    }
    layout();
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    document.addEventListener("keydown", escape);
    media.addEventListener("change", layout);
    return () => {
      el.close();
      document.removeEventListener("keydown", escape);
      media.removeEventListener("change", layout);
    };
  }, [shown, close]);
  useEffect(() => {
    if (!shown || loading || restore.current === undefined || !panel.current)
      return;
    panel.current.scrollTop = scroll.current;
    panel.current
      .querySelector<HTMLElement>('[data-sg-step="' + restore.current + '"]')
      ?.focus({ preventScroll: true });
    restore.current = undefined;
  }, [shown, loading]);
  useEffect(() => {
    if (highlight === undefined || !shown || !guide) return;
    const el = target(guide.steps[highlight]?.target);
    if (!el) return;
    el.classList.add("sg-focus");
    el.scrollIntoView({ block: "center" });
    return () => el.classList.remove("sg-focus");
  }, [highlight, shown, guide]);
  async function launch(g: Guide, index?: number) {
    if (index === undefined) {
      await open(g.id);
      return;
    }
    if (highlight === index) {
      point(undefined);
      return;
    }
    const result = await refresh();
    const fresh = result?.guides.find(
      (item) => item.id === g.id && item.contexts.includes(context),
    );
    const name = fresh?.steps[index]?.target;
    if (!name || name !== g.steps[index].target || !target(name)) return;
    locate({ guide: g.id, start: context, index, name });
    if (matchMedia("(max-width: 1099px)").matches) {
      scroll.current = panel.current?.scrollTop ?? 0;
      display("preview");
    } else point(index);
  }
  const preview = mode === "preview";
  const active = preview ? guide?.steps : steps;
  const route =
    pos && guide && !preview
      ? progress(guide, pos.start, context)
      : { offset: 0, total: active?.length ?? 0 };
  return (
    <>
      <button
        type="button"
        className="sg-launch"
        aria-label={t("Page help")}
        title={t("Page help")}
        aria-expanded={shown}
        ref={button}
        onClick={() => (shown ? close() : void open())}
      >
        <CircleHelp size={18} />
      </button>
      {shown &&
        createPortal(
          <dialog
            ref={panel}
            className="sg-panel"
            aria-label={t("Page help")}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
          >
            <header>
              {t("Page help")}
              <button
                type="button"
                className="sg-minimize"
                aria-label={t("Minimize help")}
                disabled={!data || data === "error" || loading}
                onClick={() => {
                  stop();
                  point(undefined);
                  scroll.current = panel.current?.scrollTop ?? 0;
                  restore.current = -1;
                  setSaved(remembered.current);
                  display("minimized");
                }}
              >
                <Minus size={18} />
              </button>
              <button
                type="button"
                aria-label={t("Close help")}
                onClick={close}
              >
                <X size={19} />
              </button>
            </header>
            <div className="sg">
              {data && data !== "error" && !loading ? (
                <Library
                  {...props}
                  data={data}
                  actions={{
                    launch,
                    highlight,
                    saved,
                    remember: (v) => {
                      remembered.current = v;
                    },
                    clear: () => point(undefined),
                  }}
                />
              ) : (
                <Status
                  locale={locale}
                  failed={data === "error"}
                  retry={() => void open()}
                />
              )}
            </div>
          </dialog>,
          document.body,
        )}
      {mode === "minimized" &&
        createPortal(
          <div className="sg sg-tour sg-controls">
            <button
              type="button"
              ref={(el) => {
                el?.focus();
              }}
              onClick={() => void open()}
            >
              {t("Restore help")}
            </button>
            <button type="button" aria-label={t("Dismiss")} onClick={close}>
              <X size={16} />
            </button>
          </div>,
          document.body,
        )}
      {mode === "paused" &&
        pos &&
        steps &&
        createPortal(
          <Resume
            locale={locale}
            index={route.offset + pos.index}
            total={route.total}
            resume={() => void open(pos.guide, pos)}
            close={close}
          />,
          target(pos.name)?.closest("dialog[open]") ?? document.body,
        )}
      {(mode === "tour" || preview) && pos && active && (
        <Tour
          key={pos.index}
          guide={pos.guide}
          start={pos.start}
          offset={route.offset}
          total={route.total}
          locale={locale}
          preview={preview}
          scope={scope}
          steps={active}
          index={pos.index}
          move={(index) =>
            locate({ ...pos, index, name: active[index].target })
          }
          pause={() => (preview ? close() : display("paused"))}
          finish={() => {
            if (preview || !target(pos.name)) {
              restore.current = pos.index;
              void open();
            } else close();
          }}
        />
      )}
    </>
  );
}
