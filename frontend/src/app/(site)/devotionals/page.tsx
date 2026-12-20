import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FilterBar from "@/components/FilterBar";
import Pager from "@/components/Pager";
import PostCard from "@/components/PostCard";
import { EmptyState, PageHero } from "@/components/ui";
import { getPosts } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Devotionals & news",
  description: "Daily devotionals, Bible verses, prayer points, church announcements and ministry news from Heal The World Ministries International.",
  path: "/devotionals",
});

export default function DevotionalsPage({ searchParams }: PageProps<"/devotionals">) {
  return (
    <>
      <PageHero eyebrow="Resources" title="Devotionals" accent="& news"
        lead="A word for today, prayer points, and what's happening in the ministry." />
      <section className="section-sm">
        <div className="wrap">
          <Suspense fallback={<div className="skeleton" style={{ height: 360 }} />}>
            <Posts searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

async function Posts({ searchParams }: Pick<PageProps<"/devotionals">, "searchParams">) {
  const sp = await searchParams;
  const params: Record<string, string> = {};
  for (const k of ["kind", "topic", "q", "page"]) {
    const v = sp[k];
    if (typeof v === "string" && v.trim()) params[k] = v.trim().slice(0, 100);
  }
  const data = await getPosts(new URLSearchParams(params).toString());
  if (!data.kinds.length) {
    return <EmptyState title="Coming soon">Devotionals and church news will appear here. Follow us on Facebook for the latest updates.</EmptyState>;
  }
  const tab = (kind: string) => {
    const p = new URLSearchParams(params);
    p.delete("page");
    if (kind) p.set("kind", kind);
    else p.delete("kind");
    return `/devotionals${p.size ? `?${p}` : ""}`;
  };
  return (
    <>
      <nav className="tabs" aria-label="Show">
        <Link className="tab" href={tab("")} aria-current={!params.kind ? "page" : undefined}>Everything</Link>
        {data.kinds.map((k) => (
          <Link key={k.value} className="tab" href={tab(k.value)} aria-current={params.kind === k.value ? "page" : undefined}>{k.label}</Link>
        ))}
      </nav>
      <FilterBar placeholder="Search devotionals and news…" selects={[
        { name: "topic", label: "All topics", options: data.topics.map((t) => ({ value: t, label: t })) },
      ]} />
      {data.results.length ? (
        <ul className="card-grid">
          {data.results.map((p) => <li key={p.slug}><PostCard post={p} /></li>)}
        </ul>
      ) : (
        <EmptyState title="Nothing found">Try another search or topic.</EmptyState>
      )}
      <Pager page={data.page} pages={data.pages} path="/devotionals" params={params} />
    </>
  );
}
