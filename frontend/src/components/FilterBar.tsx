"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SearchIcon } from "./icons";

type Select = { name: string; label: string; options: { value: string; label: string }[] };

/** Search box and drop-downs that update the page's address (so results can be shared and bookmarked). */
export default function FilterBar({ selects, placeholder }: { selects: Select[]; placeholder: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  function go(next: Record<string, string>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("page");
    startTransition(() => router.replace(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false }));
  }

  const active = selects.some((s) => params.get(s.name)) || params.get("q");
  return (
    <form className="filter-bar" role="search" aria-busy={pending} onSubmit={(e) => { e.preventDefault(); go({ q: q.trim() }); }}>
      <label className="filter-search">
        <span className="sr-only">Search</span>
        <SearchIcon />
        <input type="search" value={q} placeholder={placeholder} onChange={(e) => setQ(e.target.value)}
          onBlur={() => q.trim() !== (params.get("q") ?? "") && go({ q: q.trim() })} />
      </label>
      {selects.filter((s) => s.options.length > 0).map((s) => (
        <label key={s.name} className="filter-select">
          <span className="sr-only">{s.label}</span>
          <select value={params.get(s.name) ?? ""} onChange={(e) => go({ [s.name]: e.target.value })}>
            <option value="">{s.label}</option>
            {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      ))}
      {active && (
        <button type="button" className="filter-clear" onClick={() => { setQ(""); startTransition(() => router.replace(pathname, { scroll: false })); }}>
          Clear
        </button>
      )}
    </form>
  );
}
