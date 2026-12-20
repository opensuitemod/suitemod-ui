import type { ReactNode } from "react";
import {
  AdminShell,
  PageFinder,
  compose,
  resourceDestinations,
} from "@suitemod/admin";
import { adminHelp } from "@suitemod/admin/guidance";
import { Users, UserPlus } from "lucide-react";
import {
  layout,
  LayoutSwitch,
  Brand,
  page,
  context,
  options,
  urls,
} from "./workspace.js";
import "./admin.css";

const pages = compose<ReactNode>([
  {
    id: "directory",
    resources: [
      {
        id: "directory",
        label: "Directory",
        href: urls.directory,
        icon: <Users />,
        render: (content) => content,
      },
      {
        id: "new",
        label: "New team member",
        href: urls.new,
        icon: <UserPlus />,
        render: (content) => content,
      },
    ],
  },
]);
export function Frame({ children }: { children: ReactNode }) {
  const pageLayout =
    page === "help" && layout === "sidebar"
      ? "sm-split"
      : page === "help" || page === "updates"
        ? "sm-reading"
        : "";
  const help = adminHelp({
    ...options,
    layout,
    updatesUrl: urls.updates,
    context: pages.has(page) ? context : "help",
  });
  return (
    <AdminShell
      label="Directory"
      brand={<Brand />}
      resources={pages}
      current={page}
      tools={
        <>
          <PageFinder
            pages={[...resourceDestinations(pages), ...help.destinations]}
          />
          {pages.has(page) && help.toolbar}
        </>
      }
      account={
        <span className="cw-account" title="Avery Morgan">
          AM
        </span>
      }
    >
      <div className={`cw-host ${pageLayout}`}>
        <div className="cw-resource-bar">
          {page === "help" && <LayoutSwitch />}
          <nav className="cw-links" aria-label="Resources">
            {help.links}
          </nav>
        </div>
        {page === "help"
          ? help.center
          : page === "updates"
            ? help.updates
            : (pages.get(page)?.render(children) ?? children)}
      </div>
    </AdminShell>
  );
}
