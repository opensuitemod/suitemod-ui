import { useRef, useSyncExternalStore, useState, type ReactNode } from "react";
import { Menu, Moon, Sun, X, ChevronLeft, ChevronRight } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "./ui/button.js";
import type { Resource } from "./registry.js";

type ShellProps<T> = {
  resources: ReadonlyMap<string, Resource<T>>;
  current: string;
  brand: ReactNode;
  switcher?: ReactNode;
  breadcrumb?: ReactNode;
  account: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
  label: string;
};

function watchTheme(notify: () => void) {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem("suitemod.theme");
    if (saved === "light" || saved === "dark")
      root.classList.toggle("dark", saved === "dark");
  } catch {
    /* Storage can be blocked by browser policy. */
  }
  const observer = new MutationObserver(notify);
  observer.observe(root, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
function ThemeSwitch() {
  const dark = useSyncExternalStore(
    watchTheme,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  const label = dark ? "Use light theme" : "Use dark theme";
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark);
        try {
          localStorage.setItem("suitemod.theme", dark ? "light" : "dark");
        } catch {
          /* Keep the in-memory theme. */
        }
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

export function AdminShell<T>({
  resources,
  current,
  brand,
  switcher,
  breadcrumb,
  account,
  tools,
  label,
  children,
}: ShellProps<T>) {
  const [open, setOpen] = useState(false);
  const [collapsed, collapse] = useState(false);
  const sidebar = (
    <nav aria-label={label} className="sm-links">
      {Array.from(resources.values(), (r) => (
        <a
          key={r.id}
          href={r.href ?? "#" + r.id}
          title={r.label}
          aria-current={r.id === current ? "page" : undefined}
          aria-label={r.label}
          onClick={() => setOpen(false)}
        >
          {r.icon}
          <span>{r.label}</span>
        </a>
      ))}
    </nav>
  );
  return (
    <div className="sm-frame" data-collapsed={collapsed}>
      <header className="sm-header">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="hidden lg:inline-flex"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => collapse(!collapsed)}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </Button>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Menu"
            >
              <Menu />
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="sm-overlay" />
            <Dialog.Content
              className="sm-sidebar sm-mobile"
              aria-describedby={undefined}
            >
              <Dialog.Title className="px-3 py-4 font-semibold">
                {label}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close menu"
                className="absolute top-5 right-4"
              >
                <X size={20} />
              </Dialog.Close>
              {sidebar}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        {brand}
        <div className="sm-small-app">{switcher}</div>
        {breadcrumb}
        <div className="ml-auto flex items-center gap-2">
          {tools}
          <ThemeSwitch />
          {account}
        </div>
      </header>
      <div className="sm-shell">
        <aside className="sm-sidebar">
          {switcher}
          {sidebar}
        </aside>
        <main id="sm-content">{children}</main>
      </div>
    </div>
  );
}

export function Inspector({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const returnTo = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sm-overlay" />
        <Dialog.Content
          className="sm-inspector"
          onOpenAutoFocus={() => {
            if (document.activeElement instanceof HTMLElement)
              returnTo.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            if (returnTo.current?.isConnected) {
              event.preventDefault();
              returnTo.current.focus();
            }
          }}
        >
          <Dialog.Title className="text-xl font-semibold tracking-tight pr-10">
            {title}
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground mt-1">
            {description}
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button
              type="button"
              className="absolute top-6 right-5"
              size="icon"
              variant="ghost"
              aria-label="Close"
            >
              <X />
            </Button>
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
