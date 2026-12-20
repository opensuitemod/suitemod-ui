// Optional entry point. The main Admin bundle never imports Guidance.
import { createElement as h, Fragment } from "react";
import { BookOpen, Newspaper } from "lucide-react";
import { Guidance, HelpCenter, labels } from "@suitemod/guidance";
export function adminHelp({
  context,
  updatesUrl,
  layout,
  hasGuides = true,
  hasUpdates = true,
  ...options
}) {
  const t = labels(options.locale);
  const destinations = [
    {
      id: "help",
      label: t("Help center"),
      href: options.helpUrl,
      icon: h(BookOpen),
    },
    {
      id: "updates",
      label: t("What’s new"),
      href: updatesUrl,
      icon: h(Newspaper),
    },
  ].filter((item) => (item.id === "help" ? hasGuides : hasUpdates));
  return {
    destinations,
    toolbar: hasGuides ? h(Guidance, { ...options, context }) : null,
    links: destinations.map((d) =>
      h("a", { key: d.id, href: d.href }, d.label),
    ),
    center: h(HelpCenter, { ...options, layout }),
    updates: h(
      Fragment,
      null,
      h(
        "h1",
        { className: "sm-page-heading" },
        h(Newspaper, { size: 26, "aria-hidden": true }),
        t("What’s new"),
      ),
      h(HelpCenter, { ...options, updates: true }),
    ),
  };
}
