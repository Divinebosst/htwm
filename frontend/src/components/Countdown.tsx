"use client";

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
};

/** Days, hours, minutes and seconds until an event starts. Rendered only in the browser (no server/browser mismatch). */
export default function Countdown({ to }: { to: string }) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000), () => 0);
  if (!now) return <div className="countdown" aria-hidden />;
  const left = Math.max(0, Math.floor(new Date(to).getTime() / 1000) - now);
  if (!left) return null;
  const parts = [
    ["days", Math.floor(left / 86400)],
    ["hours", Math.floor((left % 86400) / 3600)],
    ["minutes", Math.floor((left % 3600) / 60)],
    ["seconds", left % 60],
  ] as const;
  return (
    <div className="countdown" role="timer" aria-label={`Starts in ${parts[0][1]} days, ${parts[1][1]} hours and ${parts[2][1]} minutes`}>
      {parts.map(([label, n]) => (
        <span key={label} className="cd-part" aria-hidden><strong>{String(n).padStart(2, "0")}</strong>{label}</span>
      ))}
    </div>
  );
}
