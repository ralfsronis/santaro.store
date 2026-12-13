"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** A media query that is `serverValue` during SSR/hydration and live afterwards. */
export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** A browser-only value that never changes after load (capabilities, etc). `null` on the server. */
export function useClientValue<T>(read: () => T): T | null {
  return useSyncExternalStore(noop, read, () => null);
}
