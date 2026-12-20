import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Pause, Play, TriangleAlert } from "lucide-react";
import type { Guide, TourStep } from "./catalog.js";
import { labels, type Locale } from "./labels.js";

export function target(name: string) {
  return Array.from(
    document.querySelectorAll<HTMLElement>("[data-guide]"),
  ).find(
    (el) =>
      el.dataset.guide === name &&
      el.getClientRects().length &&
      (el.checkVisibility?.({ visibilityProperty: true }) ??
        getComputedStyle(el).visibility === "visible") &&
      !el.closest("[inert]"),
  );
}
function valid(el: HTMLElement) {
  if (
    el.closest('[aria-invalid="true"]') ||
    el.querySelector('[aria-invalid="true"]')
  )
    return false;
  const selector = 'input:not([type="hidden"]),textarea,select';
  const fields = el.matches(selector)
    ? [el]
    : [...el.querySelectorAll(selector)];
  return fields.some((field) => {
    if (
      !(
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      ) ||
      field.disabled ||
      !field.validity.valid
    )
      return false;
    return field instanceof HTMLInputElement &&
      ["radio", "checkbox"].includes(field.type)
      ? field.checked
      : !!field.value.trim();
  });
}
export function required(steps: TourStep[], index: number) {
  for (let i = 0; i < index; i++) {
    const s = steps[i];
    if (s.advanceOn !== "valid") continue;
    const el = target(s.target);
    if (el && !valid(el)) return i;
  }
  return index;
}
const key = "suitemod.guidance.transition";
export type Handoff = { guide: string; start: string };
export function progress(guide: Guide, start: string, context: string) {
  const seen = new Set<string>();
  let offset = -1,
    total = 0;
  let page: string | undefined = start;
  while (page && !seen.has(page)) {
    seen.add(page);
    const part: TourStep[] | undefined = guide.tours?.[page];
    if (!Array.isArray(part)) break;
    if (page === context) offset = total;
    total += part.length;
    page = part.at(-1)?.nextContext;
  }
  return { offset, total };
}
export function continuation(scope: string, context: string) {
  try {
    const next = JSON.parse(sessionStorage.getItem(key) ?? "null");
    sessionStorage.removeItem(key);
    if (
      next &&
      typeof next.guide === "string" &&
      typeof next.start === "string" &&
      next.scope === scope &&
      next.context === context &&
      next.href === location.href &&
      next.expires > Date.now() &&
      next.expires <= Date.now() + 30000
    )
      return { guide: next.guide, start: next.start } as Handoff;
  } catch {
    /* Browsers may block session storage. */
  }
  return false;
}
function follow(
  e: MouseEvent,
  scope: string,
  context: string,
  guide: string,
  start: string,
) {
  if (
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey ||
    e.defaultPrevented
  )
    return;
  const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
  if (
    !(link instanceof HTMLAnchorElement) ||
    link.origin !== location.origin ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self")
  )
    return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        scope,
        guide,
        start,
        context,
        href: link.href,
        expires: Date.now() + 30000,
      }),
    );
  } catch {
    /* Keep normal navigation. */
  }
}
export type Position = {
  guide: string;
  start: string;
  index: number;
  name: string;
};
export function Tour({
  guide,
  start,
  offset,
  total,
  steps,
  index,
  move,
  pause,
  finish,
  scope,
  locale,
  preview = false,
}: {
  guide: string;
  start: string;
  offset: number;
  total: number;
  steps: TourStep[];
  index: number;
  move: (index: number) => void;
  pause: () => void;
  finish: () => void;
  scope: string;
  locale?: Locale;
  preview?: boolean;
}) {
  const t = labels(locale);
  const step = steps[index];
  const [current, select] = useState<HTMLElement>();
  const [ready, allow] = useState(false);
  const [missing, timeout] = useState(false);

  const box = useRef<HTMLElement>(null);
  const next = () => (index === steps.length - 1 ? finish() : move(index + 1));
  const latest = useRef({ next, pause });
  useEffect(() => {
    latest.current = { next, pause };
  });
  useEffect(() => {
    const update = () => select(target(step.target));
    const outside = (e: PointerEvent) => {
      if (
        preview &&
        e.target instanceof Node &&
        !box.current?.contains(e.target) &&
        !target(step.target)?.contains(e.target)
      )
        latest.current.pause();
    };
    window.addEventListener("pointerdown", outside, true);
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "open", "style", "class", "data-guide"],
    });
    const timer = setTimeout(() => timeout(true), 3000);
    const exit = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      latest.current.pause();
    };
    window.addEventListener("keydown", exit, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", outside, true);
      observer.disconnect();
      window.removeEventListener("keydown", exit, true);
    };
  }, [step, preview]);
  useEffect(() => {
    if (!current) return;
    const control = current;
    const search = control.matches('input[type="search"]');
    control.classList.add("sg-focus");
    control.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "instant",
    });
    function check() {
      allow(step.advanceOn !== "valid" || valid(control));
    }
    // Anchor next to the field when space permits. On phones keep the
    // controls at the opposite edge of the visible viewport from the target.
    function position() {
      const panel = box.current;
      if (!panel) return;
      const area = control.getBoundingClientRect();
      const viewport = window.visualViewport;
      const width = viewport?.width ?? window.innerWidth;
      const height = viewport?.height ?? window.innerHeight;
      const origin = viewport?.offsetTop ?? 0;
      const left = viewport?.offsetLeft ?? 0;
      const gap = 16;
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      const bottom = origin + height - gap - h;
      const right = left + width - gap - w;
      let x = right;
      let y =
        (area.top + area.bottom) / 2 > origin + height / 2
          ? origin + gap
          : bottom;
      if (width >= 760) {
        const below = area.bottom + gap,
          above = area.top - gap - h;
        if (search && area.right + gap <= right) {
          // Keep matching names and addresses directly below the search visible.
          x = right;
          y = Math.min(bottom, Math.max(origin + gap, area.top));
        } else if (below <= bottom || above >= origin + gap) {
          x = Math.min(
            right,
            Math.max(left + gap, area.left + (area.width - w) / 2),
          );
          y = below <= bottom ? below : above;
        } else if (
          area.right + gap <= right ||
          area.left - w - gap >= left + gap
        ) {
          x =
            area.right + gap <= right ? area.right + gap : area.left - w - gap;
          y = Math.min(bottom, Math.max(origin + gap, area.top));
        }
      }
      panel.style.inset =
        Math.round(Math.max(origin + gap, Math.min(bottom, y))) +
        "px auto auto " +
        Math.round(x) +
        "px";
    }
    function click(e: MouseEvent) {
      if (preview || step.advanceOn !== "click") return;
      if (step.nextContext) follow(e, scope, step.nextContext, guide, start);
      else latest.current.next();
    }
    function change() {
      if (!preview && step.advanceOn === "change") latest.current.next();
    }
    position();
    const size = new ResizeObserver(position);
    size.observe(control);
    const overlay = box.current;
    if (overlay) size.observe(overlay);
    window.visualViewport?.addEventListener("resize", position);
    window.visualViewport?.addEventListener("scroll", position);
    if (!preview && (step.advanceOn === "valid" || search)) {
      const field = control.matches("input,textarea,select")
        ? control
        : control.querySelector<HTMLElement>("input,textarea,select");
      field?.focus({ preventScroll: true });
    } else if (!preview && step.advanceOn === "click")
      control.focus({ preventScroll: true });
    else box.current?.focus({ preventScroll: true });
    check();
    const observer = new MutationObserver(check);
    observer.observe(control, {
      attributes: true,
      subtree: true,
      childList: true,
    });
    control.addEventListener("input", check);
    control.addEventListener("change", change);
    control.addEventListener("click", click);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      observer.disconnect();
      size.disconnect();
      window.visualViewport?.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("scroll", position);
      overlay?.style.removeProperty("inset");
      control.classList.remove("sg-focus");
      control.removeEventListener("click", click);
      control.removeEventListener("input", check);
      control.removeEventListener("change", change);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [current, step, scope, preview, guide, start]);
  const previous = steps[index - 1];
  const dialog = current?.closest("dialog[open]");
  return createPortal(
    <section
      className="sg sg-tour"
      aria-label={t("Page help")}
      tabIndex={-1}
      ref={box}
    >
      <div className="sg-controls">
        <strong>
          {preview
            ? t("Page help")
            : `${t("Step")} ${offset + index + 1} ${t("of")} ${total}`}
        </strong>
        <button
          type="button"
          onClick={pause}
          aria-label={preview ? t("Close help") : t("Pause tour")}
        >
          {preview ? <X size={18} /> : <Pause size={18} />}
        </button>
      </div>
      {!preview && total > 1 && (
        <div className="sg-progress" aria-hidden="true">
          <span style={{ width: ((offset + index + 1) * 100) / total + "%" }} />
        </div>
      )}
      <div aria-live="polite">
        <p>
          {current
            ? step.text
            : missing
              ? t("This control is unavailable.")
              : t("Waiting for the next control…")}
        </p>
        {current &&
          !preview &&
          (step.advanceOn === "click" ||
            (step.advanceOn === "valid" && !ready)) && (
            <output className="sg-required">
              <TriangleAlert aria-hidden="true" size={18} />
              <span>
                {step.advanceOn === "click"
                  ? t("Select the highlighted control.")
                  : current instanceof HTMLInputElement &&
                      current.type === "email"
                    ? t("Enter a valid email address.")
                    : t("Enter a valid value to continue.")}
              </span>
            </output>
          )}
      </div>
      <div className="sg-controls">
        {!preview && previous && target(previous.target) && (
          <button type="button" onClick={() => move(index - 1)}>
            {t("Back")}
          </button>
        )}
        {preview || (!current && missing) ? (
          <button type="button" onClick={finish}>
            {t("Back to help")}
          </button>
        ) : (
          current &&
          step.advanceOn !== "click" && (
            <button
              className="sg-primary"
              type="button"
              disabled={!ready}
              onClick={() => {
                if (step.advanceOn === "valid" && !valid(current)) {
                  allow(false);
                  return;
                }
                const earlier = required(steps, index);
                if (earlier !== index) move(earlier);
                else next();
              }}
            >
              {index === steps.length - 1 ? t("Done") : t("Next")}
            </button>
          )
        )}
      </div>
    </section>,
    dialog ?? document.body,
  );
}
export function Resume({
  index,
  total,
  resume,
  close,
  locale,
}: {
  index: number;
  total: number;
  resume: () => void;
  close: () => void;
  locale?: Locale;
}) {
  const t = labels(locale);
  return (
    <div className="sg sg-tour sg-controls">
      <button type="button" onClick={resume}>
        <Play size={16} />
        {t("Resume tour")} · {index + 1}/{total}
      </button>
      <button type="button" onClick={close} aria-label={t("Dismiss")}>
        <X size={17} />
      </button>
    </div>
  );
}
