"use client";

import { useEffect, useState } from "react";
import type { LiveStatus } from "@/lib/api";
import YouTubeLite from "./YouTubeLite";

const YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/))([A-Za-z0-9_-]{11})/;

/** The live player while the church is broadcasting (checked every minute); otherwise the message below it. */
export default function WatchLive({ initial, offline }: { initial: LiveStatus; offline: React.ReactNode }) {
  const [live, setLive] = useState(initial);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/content/live", { cache: "no-store", headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: LiveStatus | null) => d && setLive(d))
        .catch(() => {});
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!live.live) return <>{offline}</>;
  const id = live.url.match(YT)?.[1];
  return (
    <div className="watch-live">
      <p className="live-now"><span className="live-badge live-header"><span className="live-dot" aria-hidden />Live</span> {live.title}</p>
      {id ? <YouTubeLite id={id} title={live.title || "Live service"} /> : null}
      {live.url && (
        <a className="btn btn-primary" href={live.url} target="_blank" rel="noopener">
          {id ? "Watch on YouTube" : "Join the live stream"}
        </a>
      )}
    </div>
  );
}
