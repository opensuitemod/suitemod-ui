import { useCallback, useEffect, useRef, useState } from "react";
import { catalog, type Catalog } from "./catalog.js";
import { labels, type Locale } from "./labels.js";
export type Options = {
  locale?: Locale;
  endpoint: string;
  scope: string;
  helpUrl: string;
};
async function readFeed(endpoint: string, signal: AbortSignal) {
  const response = await fetch(endpoint, {
    signal,
    redirect: "error",
    cache: "no-store",
    mode: "same-origin",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw Error();
  return catalog(await response.json());
}
export function useFeed(endpoint: string) {
  const [data, set] = useState<Catalog | "error" | null>(null);
  const controller = useRef<AbortController | null>(null);
  const stop = useCallback(() => controller.current?.abort(), []);
  const refresh = useCallback(async () => {
    stop();
    const { signal } = (controller.current = new AbortController());
    try {
      const result = await readFeed(endpoint, signal);
      if (signal.aborted) return;
      set(result);
      return result;
    } catch {
      if (!signal.aborted) set("error");
    }
  }, [endpoint, stop]);
  useEffect(() => stop, [stop]);
  return { refresh, data, stop };
}
export function Status({
  failed,
  retry,
  locale,
}: {
  failed: boolean;
  retry: () => void;
  locale?: Locale;
}) {
  const t = labels(locale);
  return failed ? (
    <p role="alert">
      {t("Help is unavailable.")}{" "}
      <button type="button" onClick={retry}>
        {t("Retry")}
      </button>
    </p>
  ) : (
    <output>{t("Loading help…")}</output>
  );
}
