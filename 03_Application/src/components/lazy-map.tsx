"use client";

import dynamic from "next/dynamic";

/** Leaflet `window` gerektirdiği için yalnız istemcide yüklenir. */
export const LazyMap = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-xl border bg-muted" />,
});
