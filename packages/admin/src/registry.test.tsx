import { RowActions, type RowAction } from "./row-actions.js";
import { ApplicationSwitcher } from "./navigation.js";
import { describe, expect, it } from "vitest";
import { compose, resourceDestinations, type Resource } from "./registry.js";
import { renderToStaticMarkup } from "react-dom/server";
import { AdminShell } from "./shell.js";
import { DataTable } from "./table.js";
const users: Resource<string> = {
  id: "users",
  label: "Users",
  icon: null,
  render: (name) => <b>{name}</b>,
};
const base = { id: "platform", resources: [users] };
const staff = {
  id: "staff",
  resources: [{ ...users, id: "reports", label: "Reports" }],
};
describe("host composition", () => {
  it("derives finder destinations from registered pages, preserving explicit routes", () => {
    const pages = compose([
      base,
      {
        id: "staff",
        resources: [{ ...users, id: "links", href: "/directory" }],
      },
    ]);
    expect(resourceDestinations(pages).map((d) => d.href)).toEqual([
      "#users",
      "/directory",
    ]);
  });
  it("removes optional navigation when the host omits a module", () => {
    function markup(include: boolean) {
      const resources = compose(include ? [base, staff] : [base]);
      return renderToStaticMarkup(
        <AdminShell
          resources={resources}
          current="users"
          brand="Demo"
          label="Admin"
          account="Alex"
        >
          {resources.get("users")!.render("Alex")}
        </AdminShell>,
      );
    }
    expect(markup(true)).toContain('href="#reports"');
    expect(markup(false)).not.toContain("Reports");
    expect(markup(false)).toContain("<b>Alex</b>");
  });
  it("rejects ambiguous registrations", () => {
    expect(() => compose([base, base])).toThrow("Duplicate module");
    expect(() => compose([base, { ...base, id: "another" }])).toThrow(
      "Duplicate resource",
    );
    expect(() =>
      compose([{ ...base, resources: [{ ...users, id: "../" }] }]),
    ).toThrow("Invalid");
  });
  it("paginates with stable keys and renders an empty state", () => {
    const table = (rows: { name: string }[]) =>
      renderToStaticMarkup(
        <DataTable
          label="Users"
          columns={[{ accessorKey: "name", header: "Name" }]}
          rows={rows}
          rowKey={(r) => r.name}
          pageSize={1}
          empty="No matches"
        />,
      );
    expect(table([])).toContain("No matches");
    const page = table([{ name: "Alex" }, { name: "Lin" }]);
    expect(page).toContain("Alex");
    expect(page).not.toContain("Lin");
    expect(page).toContain("Next page");
  });
});

it("shows a plain name unless the host supplies multiple accessible destinations", () => {
  const main = {
    id: "admin",
    label: "Administration",
    href: "/administration/home",
  };
  const staff = { id: "staff", label: "Staff directory", href: "/staff/1" };
  const menu = (items: (typeof main)[]) =>
    renderToStaticMarkup(<ApplicationSwitcher items={items} current="admin" />);
  expect(menu([main])).toContain("Administration");
  expect(menu([main])).not.toContain("<summary");
  expect(menu([main, staff])).toContain('href="/staff/1"');
  expect(menu([staff])).toBe("");
});

it("only renders the record actions the host supplies", () => {
  const render = (editHref?: string, more?: RowAction[]) =>
    renderToStaticMarkup(
      <RowActions
        name="Quarterly review"
        primary={{ label: "Review", href: "/review" }}
        editHref={editHref}
        more={more}
      />,
    );
  expect(render()).toContain('href="/review"');
  expect(render()).not.toContain("Edit Quarterly review");
  expect(render()).not.toContain("More actions");
  const editable = render("/edit", [
    { label: "Copy link", onSelect: () => {} },
  ]);
  expect(editable).toContain('aria-label="Edit Quarterly review"');
  expect(editable).toContain('aria-label="More actions for Quarterly review"');
});

describe("package contracts", () => {
  it("rejects malformed module ids and unnamed destinations", () => {
    expect(() => compose([{ ...base, id: "../test" }])).toThrow(
      "Invalid module",
    );
    expect(() =>
      compose([{ ...base, resources: [{ ...users, label: " " }] }]),
    ).toThrow("Missing label");
  });
  it("leaves primary text available when no icon is supplied", () => {
    const markup = renderToStaticMarkup(
      <RowActions
        name="Example"
        primary={{ href: "/example", label: "Open" }}
      />,
    );
    expect(markup).toContain(">Open</a>");
    expect(markup).not.toContain("sm-icon-action");
    const icon = renderToStaticMarkup(
      <RowActions
        name="Example"
        primary={{ href: "/example", label: "Open", icon: <svg /> }}
      />,
    );
    expect(icon).toContain('aria-label="Open"');
    expect(icon).toContain('class="sm-action-label">Open</span>');
  });
  it("renders a controlled page once with server sort semantics", () => {
    const render = (page: number, pageSize: number) =>
      renderToStaticMarkup(
        <DataTable
          rows={[{ name: "Alex" }]}
          columns={[{ id: "name", accessorKey: "name", header: "Name" }]}
          empty="None"
          label="Directory"
          rowKey={(r) => r.name}
          pageSize={pageSize}
          server={{
            state: { page, sort: "name", descending: true },
            total: 11,
            onChange: () => {},
          }}
        />,
      );
    const page = render(1, 10);
    expect(page).toContain("Alex");
    expect(page).toContain("11–11 of 11");
    expect(page).toContain('aria-sort="descending"');
    expect(() => render(0, 0)).toThrow("pageSize");
    expect(() => render(-1, 10)).toThrow("Invalid server");
  });
  it("keeps header groups intact and table controls out of form submission", () => {
    const html = renderToStaticMarkup(
      <DataTable
        label="Directory"
        empty="None"
        rowKey={(row) => row.name}
        rows={[
          { name: "Alex", team: "Support" },
          { name: "Fran", team: "Design" },
        ]}
        pageSize={1}
        columns={[
          {
            header: "Profile",
            columns: [
              { header: "Name", accessorKey: "name" },
              { header: "Team", accessorKey: "team" },
            ],
          },
        ]}
      />,
    );
    expect(html).toMatch(/colSpan="2" scope="colgroup"/i);
    for (const button of html.match(/<button[^>]*>/g) ?? [])
      expect(button).toContain('type="button"');
  });
});

import { NotificationCenter, Toast } from "./notifications.js";
describe("optional notifications", () => {
  it("labels the trigger and keeps the exact count accessible", () => {
    const render = (unread: number) =>
      renderToStaticMarkup(
        <NotificationCenter
          items={[]}
          unread={unread}
          onRefresh={() => {}}
          onChange={() => {}}
        />,
      );
    expect(render(102)).toContain("102 unread");
    expect(render(102)).toContain("99+");
    expect(render(0)).not.toContain(">0</span>");
  });
  it("uses polite feedback for ordinary updates and alerts for problems", () => {
    for (const tone of ["success", "info", "warning", "error"] as const) {
      const html = renderToStaticMarkup(
        <Toast tone={tone} message="Status" onDismiss={() => {}} />,
      );
      expect(html).toContain(
        ["success", "info"].includes(tone) ? 'role="status"' : 'role="alert"',
      );
    }
  });
});
