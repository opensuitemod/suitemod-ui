import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, FileText, ListTree } from "lucide-react";
import { articleUrl, type Guide } from "./catalog.js";
import { labels, type Locale } from "./labels.js";

type SidebarProps = {
  sections: Map<string, Guide[]>;
  current?: Guide;
  helpUrl: string;
  locale?: Locale;
};

export function GuideSidebar({
  sections,
  current,
  helpUrl,
  locale,
}: SidebarProps) {
  const t = labels(locale);
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  // Reveal a deeply linked guide without scrolling the host page.
  useEffect(() => {
    const container = menu.current;
    const link = container?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!link || !container) return;
    const { bottom } = container.getBoundingClientRect();
    const overflow = link.getBoundingClientRect().bottom - bottom;
    if (overflow > 0) container.scrollTop += overflow + 12;
  }, [current, open]);

  useEffect(() => {
    const nav = trigger.current?.closest("nav");
    if (!open || !nav) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    function leave(event: FocusEvent) {
      if (
        event.relatedTarget instanceof Node &&
        !nav?.contains(event.relatedTarget)
      )
        setOpen(false);
    }
    nav.addEventListener("keydown", dismiss);
    nav.addEventListener("focusout", leave);
    return () => {
      nav.removeEventListener("keydown", dismiss);
      nav.removeEventListener("focusout", leave);
    };
  }, [open]);

  return (
    <nav className="sg-contents" aria-label={t("Browse guides")}>
      <button
        className="sg-browse"
        type="button"

        ref={trigger}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ListTree size={18} aria-hidden />
        {t("Browse guides")}
        <ChevronDown size={16} aria-hidden />
      </button>
      <div className="sg-tree" ref={menu} id={id}>
        {Array.from(sections, ([name, items]) => (
          <details
            key={name}
            open={
              sections.size <= 4 || !current || (current.module ?? "") === name
            }
          >
            <summary>
              <ChevronDown size={15} aria-hidden />
              {name || t("Other guides")}
            </summary>
            {items.map((item) => (
              <a
                key={item.id}

                href={articleUrl(helpUrl, item.id)}
                aria-current={item.id === current?.id ? "page" : undefined}
              >
                <FileText size={15} aria-hidden />
                <span>{item.title}</span>
              </a>
            ))}
          </details>
        ))}
      </div>
    </nav>
  );
}
