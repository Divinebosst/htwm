"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Live = { live: boolean; url: string; title: string };

const CHECK_EVERY_MS = 3 * 60 * 1000;

/** "● Live" in the header, only while the church is broadcasting. */
export default function LiveBadge({ variant = "header" }: { variant?: "header" | "bar" }) {
  const [live, setLive] = useState<Live | null>(null);

  useEffect(() => {
    let stopped = false;
    const check = () =>
      fetch("/api/content/live", { headers: { Accept: "application/json" }, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: Live | null) => !stopped && setLive(data))
        .catch(() => {});
    check();
    const timer = setInterval(() => document.visibilityState === "visible" && check(), CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  if (!live?.live) return null;
  return (
    <Link className={`live-badge live-${variant}`} href="/watch" title={live.title || "Watch live"}>
      <span className="live-dot" aria-hidden />
      Live<span className="sr-only"> now: {live.title || "watch the service"}</span>
    </Link>
  );
}
