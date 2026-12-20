import type { ReactNode } from "react";
import { Guidance, HelpCenter } from "@suitemod/guidance";
import { BookOpen, Newspaper, Users } from "lucide-react";
import {
  layout,
  LayoutSwitch,
  Brand,
  page,
  context,
  options,
  urls,
} from "./workspace.js";

// Public fictional content only. Real applications serve a filtered feed.
export function Frame({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="cw-bar">
        <Brand />
        <nav aria-label="Workspace">
          <a
            aria-current={page === "directory" ? "page" : undefined}
            href={urls.directory}
          >
            <Users />
            Directory
          </a>
          <a
            aria-current={page === "help" ? "page" : undefined}
            href={urls.help}
          >
            <BookOpen />
            Help center
          </a>
          <a
            aria-current={page === "updates" ? "page" : undefined}
            href={urls.updates}
          >
            <Newspaper />
            What’s new
          </a>
        </nav>
        <div className="cw-tools">
          {page !== "help" && page !== "updates" && (
            <Guidance {...options} context={context} />
          )}
          <span className="cw-account" title="Avery Morgan">
            AM
          </span>
        </div>
      </header>
      <main className="cw-main">
        {page === "help" ? (
          <>
            <LayoutSwitch />
            <HelpCenter {...options} layout={layout} />
          </>
        ) : page === "updates" ? (
          <>
            <h1 className="sm-page-heading">
              <Newspaper size={26} aria-hidden />
              What’s new
            </h1>
            <HelpCenter {...options} updates />
          </>
        ) : (
          children
        )}
      </main>
    </>
  );
}
