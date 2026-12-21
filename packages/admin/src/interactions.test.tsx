// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  AdminShell,
  ApplicationSwitcher,
  DataTable,
  Inspector,
  NotificationCenter,
  PageFinder,
  Toast,
} from "./index.js";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

const pages = [
  { id: "office", label: "Office", href: "#office" },
  { id: "orders", label: "Orders", href: "#orders" },
];

it("returns focus on Escape and keeps the finder out of an open inspector", async () => {
  const user = userEvent.setup();
  const finder = <PageFinder pages={pages} />;
  const close = vi.fn();
  const { rerender } = render(
    <>
      {finder}
      <Inspector title="Order" description="Order details" onClose={close}>
        Draft
      </Inspector>
    </>,
  );
  await user.keyboard("{Control>}k{/Control}");
  expect(screen.queryByRole("searchbox")).toBeNull();
  await user.keyboard("{Escape}");
  expect(close).toHaveBeenCalledOnce();
  rerender(<>{finder}</>);
  await user.keyboard("{Control>}k{/Control}");
  const input = screen.getByRole("searchbox");
  await user.type(input, "unknown{Enter}");
  expect(screen.getByRole("status").textContent).toBe("No matching pages");
  await user.clear(input);
  await user.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(
    screen.getByRole("link", { name: "Orders" }),
  );
  await user.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(
    screen.getByRole("link", { name: "Office" }),
  );
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("keeps the selected application and page distinct when switching layouts", async () => {
  const user = userEvent.setup();
  const resources = new Map([
    ["inbox", { id: "inbox", label: "Inbox", icon: null, render: () => null }],
  ]);
  localStorage.setItem("suitemod.theme", "dark");
  render(
    <AdminShell
      label="Folders"
      resources={resources}
      current="inbox"
      account={null}
      brand="Office"
      switcher={<ApplicationSwitcher current="office" items={pages} />}
    >
      Mail
    </AdminShell>,
  );
  await user.click(screen.getByRole("button", { name: "Use light theme" }));
  expect(localStorage.getItem("suitemod.theme")).toBe("light");
  const sidebar = within(screen.getByRole("complementary"));
  const switcher = sidebar.getByTitle("Switch application");
  await user.click(switcher);
  expect(
    sidebar.getByRole("link", { name: "Office" }).getAttribute("aria-current"),
  ).toBe("true");
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(switcher);
  await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
  expect(
    screen.getByRole("link", { name: "Inbox" }).getAttribute("aria-current"),
  ).toBe("page");
  await user.click(screen.getByRole("button", { name: "Menu" }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("link", { name: "Inbox" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("keeps unread links in place after a refused write and marks all from the newest visible snapshot", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn().mockResolvedValue(false);
  const onRefresh = vi.fn();
  const items = [
    { id: "8", title: "Saved", created: "Today", unread: false },
    {
      id: "7",
      title: "Invite",
      created: "Yesterday",
      unread: true,
      href: "#invite",
    },
  ];
  const props = { items, unread: 1, onChange, onRefresh };
  const { rerender } = render(<NotificationCenter {...props} loading />);
  await user.click(screen.getByRole("button", { name: /Notifications,/ }));
  const link = screen.getByRole("link", { name: "Invite" });
  await user.click(link);
  expect(onChange).not.toHaveBeenCalled();
  rerender(<NotificationCenter {...props} />);
  const before = location.href;
  await user.click(link);
  expect(onChange).toHaveBeenCalledWith("read", "7");
  expect(location.href).toBe(before);
  rerender(<NotificationCenter {...props} error="Offline" />);
  await user.click(screen.getByText("Reload"));
  expect(onRefresh).toHaveBeenCalledTimes(2);
  await user.click(screen.getByText("Unread (1)"));
  expect(screen.queryByText("Saved")).toBeNull();
  await user.click(screen.getByText("Mark all read"));
  expect(onChange).toHaveBeenLastCalledWith("all", "8");
});

it("holds feedback while focused and cancels the previous timeout for an error", () => {
  vi.useFakeTimers();
  const onDismiss = vi.fn();
  const { rerender } = render(
    <Toast message="Saved" duration={1000} onDismiss={onDismiss} />,
  );
  const button = screen.getByRole("button", { name: "Dismiss" });
  fireEvent.focus(button);
  vi.advanceTimersByTime(1500);
  expect(onDismiss).not.toHaveBeenCalled();
  fireEvent.blur(button);
  rerender(<Toast tone="error" message="Save failed" onDismiss={onDismiss} />);
  vi.advanceTimersByTime(10000);
  expect(onDismiss).not.toHaveBeenCalled();
  fireEvent.click(within(screen.getByRole("alert")).getByRole("button"));
  expect(onDismiss).toHaveBeenCalledOnce();
});

it("preserves the server sort on page changes and resets paging on a new sort", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const state = { page: 1, sort: "name", descending: false };
  render(
    <DataTable
      label="Directory"
      rows={[{ name: "Lee" }]}
      columns={[{ id: "name", accessorKey: "name", header: "Name" }]}
      rowKey={(r) => r.name}
      empty="None"
      pageSize={1}
      server={{ state, total: 3, onChange }}
    />,
  );
  for (const [name, page] of [
    ["Previous page", 0],
    ["Next page", 2],
  ] as const) {
    await user.click(screen.getByRole("button", { name }));
    expect(onChange).toHaveBeenLastCalledWith({ ...state, page });
  }
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(onChange).toHaveBeenLastCalledWith({
    ...state,
    page: 0,
    descending: true,
  });
  // The caller has not returned the replacement page yet.
  expect(screen.getByText("Lee")).toBeTruthy();
});
