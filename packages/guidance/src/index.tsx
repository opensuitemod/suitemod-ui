import { useEffect } from "react";
import { useFeed, Status } from "./feed.js";
import { Library, type CenterOptions } from "./library.js";
export type { Guide, Step, Catalog, TourStep, Release } from "./catalog.js";
export { labels, type Locale } from "./labels.js";
export { Guidance } from "./launcher.js";
export type { CenterOptions, HelpLayout } from "./library.js";
export type { Options } from "./feed.js";
function Center(props: CenterOptions) {
  const { data, refresh } = useFeed(props.endpoint);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <div
      className={
        props.updates
          ? "sg sg-updates sm-reading"
          : props.layout === "sidebar"
            ? "sg sg-center sg-sidebar sm-split"
            : "sg sg-center sm-reading"
      }
    >
      {data && data !== "error" ? (
        <Library {...props} data={data} />
      ) : (
        <Status
          locale={props.locale}
          failed={data === "error"}
          retry={refresh}
        />
      )}
    </div>
  );
}
export function HelpCenter(props: CenterOptions) {
  return <Center key={JSON.stringify(props)} {...props} />;
}
