import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronsUpDown, Check, Search, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "./ui/button.js";
import { Input } from "./ui/input.js";

export type Destination = {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
};
// React 19 callback ref shared by native disclosure menus.
export function dismissible(element: HTMLDetailsElement | null) {
  if (!element) return;
  const node = element;
  function dismiss(e: Event) {
    if (node.open && !node.contains(e.target as Node)) node.open = false;
  }
  function escape(e: KeyboardEvent) {
    if (e.key === "Escape" && node.open) {
      node.open = false;
      node.querySelector("summary")?.focus();
    }
  }
  document.addEventListener("keydown", escape);
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  return () => {
    document.removeEventListener("keydown", escape);
    document.removeEventListener("pointerdown", dismiss);
    document.removeEventListener("focusin", dismiss);
  };
}

export function ApplicationSwitcher({
  items,
  current,
}: {
  items: Destination[];
  current: string;
}) {
  const active = items.find((d) => d.id === current);
  if (!active) return null;
  if (items.length === 1)
    return <span className="sm-app-name">{active.label}</span>;
  return (
    <details className="sm-app" ref={dismissible}>
      <summary title="Switch application">
        <span>
          <small>Current application </small>
          {active.label}
        </span>
        <ChevronsUpDown size={17} />
      </summary>
      <div>
        {items.map((d) => (
          <a
            key={d.id}
            href={d.href}
            onClick={(event) => {
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
            aria-current={current === d.id ? "true" : undefined}
          >
            {d.icon}
            {d.label}
            {current === d.id && <Check size={16} />}
          </a>
        ))}
      </div>
    </details>
  );
}
export function PageFinder({ pages }: { pages: Destination[] }) {
  const [open, show] = useState(false);
  const [term, search] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function openFinder(e: KeyboardEvent) {
      if (
        !e.defaultPrevented &&
        !e.isComposing &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('dialog:modal,[role="dialog"][data-state=open]')
      ) {
        e.preventDefault();
        search("");
        show(true);
      }
    }
    document.addEventListener("keydown", openFinder);
    return () => document.removeEventListener("keydown", openFinder);
  }, []);
  const matches = pages.filter((p) =>
    p.label.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        show(value);
        search("");
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          className="sm-find"
          type="button"
          title="Go to page"
          aria-keyshortcuts="Control+k Meta+k"
        >
          <Search />
          <span>Go to page </span>
          <kbd>Ctrl K</kbd>
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sm-overlay" />
        <Dialog.Content
          className="sm-finder"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            input.current?.focus();
          }}
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            const links = Array.from(list.current?.querySelectorAll("a") ?? []);
            const i = links.indexOf(
              document.activeElement as HTMLAnchorElement,
            );
            if (!links.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              links[
                i === -1
                  ? e.key === "ArrowDown"
                    ? 0
                    : links.length - 1
                  : (i + (e.key === "ArrowDown" ? 1 : -1) + links.length) %
                    links.length
              ].focus();
            }
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
              e.preventDefault();
              links[0].click();
            }
          }}
        >
          <Dialog.Title>Go to page</Dialog.Title>
          <Dialog.Close type="button" aria-label="Close page finder">
            <X size={18} />
          </Dialog.Close>
          <Input
            type="search"
            aria-label="Find a page"
            placeholder="Search pages"
            ref={input}
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <div ref={list}>
            {matches.map((p) => (
              <a
                key={p.id}
                href={p.href}
                onClick={() => {
                  show(false);
                  search("");
                }}
              >
                {p.icon}
                {p.label}
              </a>
            ))}
            {!matches.length && <output>No matching pages</output>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
