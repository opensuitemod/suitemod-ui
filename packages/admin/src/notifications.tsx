import { type MouseEvent, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Bell,
  CheckCheck,
  CircleCheck,
  Info,
  Mail,
  MailOpen,
  TriangleAlert,
  CircleAlert,
  X,
} from "lucide-react";
import { Button } from "./ui/button.js";

const icons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};
export type NoticeTone = keyof typeof icons;
export type InboxItem = {
  id: string;
  title: string;
  body?: string;
  created: string;
  unread: boolean;
  href?: string;
  tone?: NoticeTone;
};
export type InboxAction = "read" | "unread" | "dismiss" | "all";

export function Toast({
  tone = "info",
  message,
  onDismiss,
  duration,
}: {
  tone?: NoticeTone;
  message: string;
  onDismiss: () => void;
  duration?: number;
}) {
  const Icon = icons[tone];
  const [paused, pause] = useState(false);
  const timeout =
    duration ?? (tone === "success" || tone === "info" ? 6000 : 0);
  useEffect(() => {
    if (paused || !timeout) return;
    const timer = window.setTimeout(onDismiss, timeout);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss, paused, timeout]);
  return (
    <div
      className="sm-toast"
      data-tone={tone}
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
    >
      <Icon aria-hidden size={19} />
      <span>{message}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Dismiss"
        onClick={onDismiss}
      >
        <X />
      </Button>
    </div>
  );
}

type InboxProps = {
  unread: number;
  items: readonly InboxItem[];
  loading?: boolean;
  error?: string;
  onChange: (action: InboxAction, id: string) => void | Promise<boolean | void>;
  onRefresh: () => void;
  onLoadMore?: () => void;
};

export function NotificationCenter({
  unread,
  items,
  loading,
  error,
  onChange,
  onRefresh,
  onLoadMore,
}: InboxProps) {
  const [onlyUnread, filter] = useState(false);
  async function openItem(
    event: MouseEvent<HTMLAnchorElement>,
    item: InboxItem,
  ) {
    if (event.defaultPrevented || event.altKey || !item.unread) return;
    if (loading) {
      event.preventDefault();
      return;
    }
    // Preserve native new-tab and new-window gestures. For same-tab navigation
    // wait for the write so the destination renders the correct unread count.
    const sameTab =
      event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const href = event.currentTarget.href;
    if (sameTab) event.preventDefault();
    const saved = await onChange("read", item.id);
    if (sameTab && saved !== false) window.location.assign(href);
  }
  const visible = onlyUnread ? items.filter((item) => item.unread) : items;
  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) {
          filter(false);
          onRefresh();
        }
      }}
    >
      <Dialog.Trigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="sm-bell"
          aria-label={`Notifications, ${unread} unread`}
        >
          <Bell aria-hidden />
          {unread > 0 && (
            <span aria-hidden>{unread > 99 ? "99+" : unread}</span>
          )}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sm-overlay sm-inbox-overlay" />
        <Dialog.Content className="sm-inbox" aria-describedby={undefined}>
          <div className="sm-inbox-head">
            <Dialog.Title>Notifications</Dialog.Title>
            <Dialog.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close notifications"
              >
                <X />
              </Button>
            </Dialog.Close>
          </div>
          <div className="sm-inbox-tools">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={!onlyUnread}
              onClick={() => filter(false)}
            >
              All
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={onlyUnread}
              onClick={() => filter(true)}
            >
              Unread ({unread})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={loading || !unread || !items[0]}
              onClick={() => onChange("all", items[0].id)}
            >
              <CheckCheck aria-hidden />
              Mark all read
            </Button>
          </div>
          {error && (
            <p role="alert">
              {error}{" "}
              <Button type="button" variant="outline" onClick={onRefresh}>
                Reload
              </Button>
            </p>
          )}
          <div className="sm-inbox-list" aria-busy={loading}>
            {visible.map((item) => {
              const Icon = icons[item.tone ?? "info"];
              return (
                <article
                  key={item.id}
                  data-unread={item.unread}
                  data-tone={item.tone ?? "info"}
                >
                  <Icon size={18} aria-hidden />
                  <div>
                    <h3>
                      {item.unread && (
                        <span className="sr-only">Unread · </span>
                      )}
                      {item.href ? (
                        <a
                          href={item.href}
                          onClick={(event) => void openItem(event, item)}
                          onAuxClick={(event) => {
                            if (event.button === 1) void openItem(event, item);
                          }}
                        >
                          {item.title}
                        </a>
                      ) : (
                        item.title
                      )}
                    </h3>
                    {item.body && <p>{item.body}</p>}
                    <small>{item.created}</small>
                  </div>
                  <div className="sm-inbox-actions">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={loading}
                      aria-label={`Mark ${item.title} as ${item.unread ? "read" : "unread"}`}
                      title={item.unread ? "Mark as read" : "Mark as unread"}
                      onClick={() =>
                        onChange(item.unread ? "read" : "unread", item.id)
                      }
                    >
                      {item.unread ? <Mail /> : <MailOpen />}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={loading}
                      title="Dismiss"
                      aria-label={"Dismiss " + item.title}
                      onClick={() => onChange("dismiss", item.id)}
                    >
                      <X />
                    </Button>
                  </div>
                </article>
              );
            })}
            {!visible.length && !loading && !error && (
              <p>
                {onlyUnread
                  ? unread
                    ? "Load older messages to find unread notifications."
                    : "You’re all caught up."
                  : "No notifications yet."}
              </p>
            )}
            {loading && <output>Updating notifications…</output>}
            {onLoadMore && (
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={onLoadMore}
              >
                Load older messages
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
