// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HelpCenter, type Guide } from "./index.js";

const options = {
  endpoint: "/feed",
  scope: "desk-1",
  helpUrl: "/help?lang=en",
};
const article: Guide = {
  id: "returns",
  module: "Loans",
  contexts: ["desk"],
  title: "Return equipment",
  body: "See [Damage policy](?guide=damage)",
  steps: [{ text: "Scan the label", target: "barcode" }],
};
const policy = {
  ...article,
  id: "damage",
  title: "Damage policy",
  module: "Repairs",
  contexts: [],
  steps: [],
  body: "Contact the repair team.",
};
const feed = (...guides: Guide[]) => Response.json({ guides, updates: "" });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

it("a late response cannot replace another reader's guides after a failed load and retry", async () => {
  let resolve!: (value: Response) => void;
  const previous = new Promise<Response>((done) => {
    resolve = done;
  });
  const request = vi
    .fn()
    .mockReturnValueOnce(previous)
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(feed(policy));
  vi.stubGlobal("fetch", request);
  const view = render(<HelpCenter {...options} />);
  view.rerender(<HelpCenter {...options} scope="desk-2" />);
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  await userEvent.click(await screen.findByRole("button", { name: "Retry" }));
  await screen.findByText(policy.title);
  await act(async () => resolve(feed(article)));
  expect(screen.queryByText(article.title)).toBeNull();
  expect(screen.getByText(policy.title)).toBeTruthy();
});

it("restores a bookmarked checklist only for the same reader and step list", async () => {
  const user = userEvent.setup();
  let current = article;
  history.replaceState(null, "", "/help?guide=returns");
  vi.stubGlobal("fetch", async () => feed(current, policy));
  const center = (scope: string) => (
    <HelpCenter {...options} scope={scope} layout="sidebar" />
  );
  const view = render(center("first"));
  const checked = async () =>
    (await screen.findByRole<HTMLInputElement>("checkbox")).checked;
  await user.click(await screen.findByRole("checkbox"));
  expect(await checked()).toBe(true);
  // The sidebar and the rendered article have separate navigation links.
  const markdown = await screen.findByText(policy.title, {
    selector: 'a[target="_blank"]',
  });
  expect(markdown.getAttribute("href")).toBe("/help?lang=en&guide=damage");
  const browse = screen.getByRole("button", { name: "Browse guides" });
  await user.click(browse);
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(browse);
  const search = screen.getByRole("searchbox");
  await user.type(search, "xyzzy");
  expect(screen.queryByRole("checkbox")).toBeNull();
  await user.clear(search);
  expect(await checked()).toBe(true);
  view.rerender(center("other"));
  expect(await checked()).toBe(false);
  view.rerender(center("first"));
  expect(await checked()).toBe(true);
  current = {
    ...article,
    steps: [{ text: "Check condition", target: "inspection" }],
  };
  view.rerender(
    <HelpCenter
      {...options}
      scope="first"
      layout="sidebar"
      endpoint="/updated"
    />,
  );
  expect(await checked()).toBe(false);
});

it("keeps module filtering when searching and does not mix archived notes into current releases", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("fetch", async () =>
    Response.json({
      guides: [article, policy],
      updates: "Earlier changes",
      releases: [
        {
          id: "opening",
          date: "2026-05-01",
          title: "Repair desk opened",
          body: "Bring your item",
          module: "Repairs",
        },
      ],
    }),
  );
  const view = render(<HelpCenter {...options} />);
  await user.click(await screen.findByRole("button", { name: "Repairs" }));
  await user.type(screen.getByRole("searchbox"), "equipment");
  expect(screen.queryByText(article.title)).toBeNull();
  await user.selectOptions(screen.getByRole("combobox"), "Loans");
  expect(screen.getByText(article.title)).toBeTruthy();
  view.rerender(<HelpCenter {...options} updates />);
  const release = await screen.findByRole("article");
  expect(within(release).getByText("Repair desk opened")).toBeTruthy();
  expect(within(release).queryByText("Earlier changes")).toBeNull();
  expect(screen.getByText("Earlier changes")).toBeTruthy();
});
