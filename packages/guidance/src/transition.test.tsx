// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Guidance, type Guide } from "./index.js";
import { continuation } from "./tour.js";

// jsdom has no layout or native dialog controls. The packed Playwright
// consumer checks geometry, modal focus and real document navigation.
beforeEach(() => {
  // Exercise the narrow-screen preview, independent of the test host width.
  vi.stubGlobal("matchMedia", () =>
    Object.assign(new EventTarget(), { matches: true }),
  );
  Object.assign(HTMLDialogElement.prototype, {
    show(this: HTMLDialogElement) {
      this.open = true;
    },
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
  HTMLElement.prototype.scrollIntoView = () => {};
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(
    function (this: HTMLElement) {
      return (this.hidden
        ? []
        : [this.getBoundingClientRect()]) as unknown as DOMRectList;
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});

const options = {
  scope: "staff",
  context: "start",
  endpoint: "/feed",
  helpUrl: "/help",
};
const guide: Guide = {
  id: "returns",
  title: "Return equipment",
  body: "Only return inspected equipment.",
  contexts: ["start", "finish"],
  steps: [{ target: "code", text: "Check the barcode" }],
  tours: {
    start: [
      { target: "code", text: "Scan a code", advanceOn: "valid" },
      { target: "inspect", text: "Check the condition" },
      {
        target: "review",
        text: "Review this return",
        advanceOn: "click",
        nextContext: "finish",
      },
    ],
    finish: [{ target: "confirm", text: "Confirm receipt" }],
  },
};
const button = (name: string | RegExp) => screen.findByRole("button", { name });
function desk() {
  const user = userEvent.setup();
  const request = vi.fn(async () =>
    Response.json({ guides: [guide], updates: "" }),
  );
  vi.stubGlobal("fetch", request);
  render(
    <>
      <Guidance {...options} />
      <input aria-label="Code" data-guide="code" required />
      <input type="checkbox" aria-label="Inspected" data-guide="inspect" />
      <a href="#review" data-guide="review">
        Review
      </a>
    </>,
  );
  return { request, user };
}

it("rechecks earlier required fields after pause and rejects a changed destination", async () => {
  const { user } = desk();
  await user.click(await button("Page help"));
  await user.click(await button("Start guided tour"));
  const code = screen.getByRole("textbox");
  expect(((await button("Next")) as HTMLButtonElement).disabled).toBe(true);
  await user.type(code, "L-12");
  await user.click(await button("Next"));
  await screen.findByText("Check the condition");
  await user.keyboard("{Escape}");
  await user.clear(code);
  await user.click(await button(/Resume tour/));
  await screen.findByText("Scan a code");
  await user.type(code, "L-13");
  await user.click(await button("Next"));
  await user.click(await button("Next"));
  await screen.findByText("Review this return");
  const link = screen.getByRole("link", { name: "Review" });
  fireEvent.click(link, { ctrlKey: true });
  expect(sessionStorage.getItem("suitemod.guidance.transition")).toBeNull();
  await user.click(link);
  await waitFor(() => expect(location.hash).toBe("#review"));
  expect(continuation("staff", "finish")).toEqual({
    guide: guide.id,
    start: options.context,
  });
  expect(continuation("staff", "finish")).toBe(false);
  await user.click(link);
  history.replaceState(null, "", "#other");
  expect(continuation("staff", "finish")).toBe(false);
});

it("restores the help search without retaining a revoked field highlight", async () => {
  const { user, request } = desk();
  await user.click(await button("Page help"));
  const field = screen.getByRole("textbox");
  await user.click(await button("Show me"));
  await waitFor(() => expect(field.classList.contains("sg-focus")).toBe(true));
  await user.click(await button("Back to help"));
  await user.click(await button("All guides"));
  expect(field.classList.contains("sg-focus")).toBe(false);
  await user.type(screen.getByRole("searchbox"), "equipment");
  await user.click(await button("Minimize help"));
  request.mockResolvedValueOnce(Response.json({ guides: [], updates: "" }));
  await user.click(await button("Restore help"));
  expect((await screen.findByRole<HTMLInputElement>("searchbox")).value).toBe(
    "equipment",
  );
  expect(screen.queryByText(guide.title)).toBeNull();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("discards stale or mismatched handoffs on first read", () => {
  const now = Date.now();
  const next = {
    guide: "returns",
    start: "start",
    context: "finish",
    scope: "staff",
    href: location.href,
    expires: now + 20000,
  };
  for (const override of [
    { scope: "other" },
    { context: "other" },
    { expires: now - 1 },
    { expires: now + 60000 },
  ]) {
    sessionStorage.setItem(
      "suitemod.guidance.transition",
      JSON.stringify({ ...next, ...override }),
    );
    expect(continuation("staff", "finish")).toBe(false);
    expect(sessionStorage.getItem("suitemod.guidance.transition")).toBeNull();
  }
});
