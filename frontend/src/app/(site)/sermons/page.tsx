import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FilterBar from "@/components/FilterBar";
import Pager from "@/components/Pager";
import SermonCard from "@/components/SermonCard";
import YouTubeLite from "@/components/YouTubeLite";
import { ArrowIcon } from "@/components/icons";
import { EmptyState, PageHero, niceDate } from "@/components/ui";
import { getSermons, getSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Sermons",
  description: "Watch and listen to sermons from Apostle Chrispen Mahovo, Prophetess Yvonne Mahovo and Heal The World Ministries International.",
  path: "/sermons",
});

const KEYS = ["q", "speaker", "series", "topic", "year", "page"] as const;

export default function SermonsPage({ searchParams }: PageProps<"/sermons">) {
  return (
    <>
      <PageHero eyebrow="Sermons" title="Watch and" accent="listen again"
        lead="Messages of faith, healing and deliverance. Search by speaker, series or topic." />
      <section className="section-sm">
        <div className="wrap">
          <Suspense fallback={<GridSkeleton />}>
            <SermonResults searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="card-grid" aria-busy="true">
      {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}
    </div>
  );
}

async function SermonResults({ searchParams }: Pick<PageProps<"/sermons">, "searchParams">) {
  const sp = await searchParams;
  const params: Record<string, string> = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v.trim()) params[k] = v.trim().slice(0, 100);
  }
  const query = new URLSearchParams(params).toString();
  const [data, settings] = await Promise.all([getSermons(query), getSettings()]);
  const filtering = Object.keys(params).some((k) => k !== "page");
  const { filters } = data;
  const featured = !filtering && data.page === 1 ? data.results.find((s) => s.video_id) : undefined;
  const rest = data.results.filter((s) => s !== featured);
  const total = filters.speakers.length + filters.series.length + filters.topics.length + data.count;

  if (!total) {
    return (
      <EmptyState title="Sermons are on their way"
        action={settings.social.youtube ? <a className="btn btn-primary" href={settings.social.youtube} target="_blank" rel="noopener">Watch on YouTube</a> : undefined}>
        Recent sermons will be posted here. Meanwhile you can watch the ministry on YouTube and Facebook.
      </EmptyState>
    );
  }

  return (
    <>
      <FilterBar placeholder="Search sermons, scriptures…" selects={[
        { name: "speaker", label: "All speakers", options: filters.speakers.map((v) => ({ value: v, label: v })) },
        { name: "series", label: "All series", options: filters.series.map((v) => ({ value: v, label: v })) },
        { name: "topic", label: "All topics", options: filters.topics.map((v) => ({ value: v, label: v })) },
        { name: "year", label: "Any year", options: filters.years.map((v) => ({ value: String(v), label: String(v) })) },
      ]} />
      {featured && (
        <article className="sermon-feature">
          <YouTubeLite id={featured.video_id} title={featured.title} thumbnail={featured.thumbnail_url} />
          <div className="sermon-feature-copy">
            <p className="eyebrow">Latest sermon</p>
            <h2>{featured.title}</h2>
            <p className="muted">{[featured.speaker, niceDate(featured.preached_on), featured.scripture].filter(Boolean).join(" · ")}</p>
            {featured.summary && <p>{featured.summary}</p>}
            <Link className="link-arrow" href={`/sermons/${featured.slug}`}>Sermon page <ArrowIcon /></Link>
          </div>
        </article>
      )}
      {data.count === 0 ? (
        <EmptyState title="No sermons found">Try a different search or clear the filters.</EmptyState>
      ) : (
        <ul className="card-grid">
          {rest.map((s) => <li key={s.slug}><SermonCard sermon={s} /></li>)}
        </ul>
      )}
      <Pager page={data.page} pages={data.pages} path="/sermons" params={params} />
    </>
  );
}
