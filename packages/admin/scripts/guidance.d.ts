import type { ReactElement } from "react";
import type { HelpLayout, Options } from "@suitemod/guidance";
import type { Destination } from "./navigation.js";
export declare function adminHelp(
  options: Options & {
    context: string;
    updatesUrl: string;
    layout?: HelpLayout;
    hasGuides?: boolean;
    hasUpdates?: boolean;
  },
): {
  destinations: Destination[];
  toolbar: ReactElement | null;
  links: ReactElement[];
  center: ReactElement;
  updates: ReactElement;
};
