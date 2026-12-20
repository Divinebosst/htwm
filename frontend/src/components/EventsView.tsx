"use client";

import Link from "next/link";
import { useState } from "react";
import type { ChurchEvent } from "@/lib/api";
import { EventCard } from "./Events";
import { ArrowIcon, GridIcon, ListIcon } from "./icons";

/** Upcoming events as cards, or as a month calendar. */
export default function EventsView({ events, tz }: { events: ChurchEvent[]; tz: string }) {
  const [view, setView] = useState<"list" | "calendar">("list");
  return (
    <>
      <div className="view-toggle" role="group" aria-label="View">
        <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><ListIcon /> List</button>
        <button type="button" aria-pressed={view === "calendar"} onClick={() => setView("calendar")}><GridIcon /> Calendar</button>
      </div>
      {view === "list" ? (
        <div className="event-cards">
          {events.map((e) => <EventCard key={e.id} event={e} tz={tz} />)}
        </div>
      ) : (
        <MonthCalendar events={events} tz={tz} />
      )}
    </>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function dayKey(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function MonthCalendar({ events, tz }: { events: ChurchEvent[]; tz: string }) {
  const first = events[0] ? dayKey(events[0].starts_at, tz) : dayKey(new Date().toISOString(), tz);
  const [month, setMonth] = useState(() => ({ y: Number(first.slice(0, 4)), m: Number(first.slice(5, 7)) - 1 }));
  const start = new Date(Date.UTC(month.y, month.m, 1));
  const daysIn = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const lead = (start.getUTCDay() + 6) % 7; // Monday first
  const byDay = new Map<string, ChurchEvent[]>();
  for (const e of events) {
    // Multi-day events appear on each of their days
    const s = new Date(e.starts_at);
    const end = new Date(e.ends_at ?? e.starts_at);
    for (let d = new Date(s); d <= end && byDay.size < 400; d = new Date(d.getTime() + 86400000)) {
      const k = dayKey(d.toISOString(), tz);
      byDay.set(k, [...(byDay.get(k) ?? []), e]);
    }
    const lastKey = dayKey(end.toISOString(), tz);
    if (!byDay.get(lastKey)?.includes(e)) byDay.set(lastKey, [...(byDay.get(lastKey) ?? []), e]);
  }
  const label = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
  const today = dayKey(new Date().toISOString(), tz);
  const move = (d: number) => setMonth(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="share-btn" onClick={() => move(-1)} aria-label="Previous month"><ArrowIcon className="flip" /></button>
        <h2 aria-live="polite">{label}</h2>
        <button type="button" className="share-btn" onClick={() => move(1)} aria-label="Next month"><ArrowIcon /></button>
      </div>
      <div className="calendar-grid" role="grid" aria-label={label}>
        {DAYS.map((d) => <div key={d} className="cal-dow" role="columnheader">{d}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} className="cal-day empty" />)}
        {Array.from({ length: daysIn }, (_, i) => {
          const key = `${month.y}-${String(month.m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
          const items = byDay.get(key) ?? [];
          return (
            <div key={key} className={`cal-day${items.length ? " has-events" : ""}${key === today ? " today" : ""}`} role="gridcell">
              <span className="cal-num">{i + 1}</span>
              {items.map((e) => <Link key={e.id} href={`/events/${e.slug}`} className="cal-event">{e.title}</Link>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
