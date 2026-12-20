import type { ReactNode } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Ellipsis, Pencil } from "lucide-react";

export type RowAction = {
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  onSelect: () => void;
};

export function RowActions({
  name,
  primary,
  editHref,
  more = [],
  busy = false,
}: {
  name: string;
  primary: { label: string; href: string; icon?: ReactNode };
  editHref?: string;
  more?: RowAction[];
  busy?: boolean;
}) {
  return (
    <fieldset className="sm-row-actions" aria-label={"Actions for " + name}>
      <Tooltip.Provider delayDuration={300}>
        {primary.icon ? (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                className="sm-primary-action sm-icon-action"
                href={primary.href}
                aria-label={primary.label}
              >
                <span aria-hidden="true">{primary.icon}</span>
                <span className="sm-action-label">{primary.label}</span>
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content sideOffset={4} className="sm-action-tip">
                {primary.label}
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        ) : (
          <a className="sm-primary-action" href={primary.href}>
            {primary.label}
          </a>
        )}
        {editHref && (
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                className="sm-edit-action"
                href={editHref}
                aria-label={"Edit " + name}
              >
                <Pencil size={16} aria-hidden />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content sideOffset={4} className="sm-action-tip">
                Edit
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        )}
      </Tooltip.Provider>
      {more.length > 0 && (
        <Menu.Root modal={false}>
          <Menu.Trigger
            className="sm-more-action"
            type="button"
            disabled={busy}
            aria-label={"More actions for " + name}
          >
            <Ellipsis size={18} aria-hidden />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              className="sm-action-menu"
              align="end"
              sideOffset={4}
              collisionPadding={8}
              aria-label={"More actions for " + name}
            >
              {more.map((action) => (
                <Menu.Item
                  key={action.label}
                  data-destructive={action.destructive || undefined}
                  onSelect={action.onSelect}
                >
                  {action.icon}
                  {action.label}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      )}
    </fieldset>
  );
}
