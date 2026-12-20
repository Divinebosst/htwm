import type { Metadata } from "next";
import { Suspense } from "react";
import Pager from "@/components/Pager";
import YouTubeLite from "@/components/YouTubeLite";
import { TestimonyForm } from "@/components/forms";
import { LockIcon, QuoteIcon } from "@/components/icons";
import { EmptyState, PageHero, SectionHead } from "@/components/ui";
import { getTestimonies } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Testimonies",
  description: "Healings, miracles and deliverances: testimonies from Heal The World Ministries International. Share what God has done for you.",
  path: "/testimonies",
});

export default function TestimoniesPage({ searchParams }: PageProps<"/testimonies">) {
  return (
    <>
      <PageHero eyebrow="Testimonies" title="What God" accent="is doing"
        lead="“And they overcame him by the blood of the Lamb, and by the word of their testimony.” Revelation 12:11" />
      <section className="section-sm">
        <div className="wrap">
          <Suspense fallback={<div className="skeleton" style={{ height: 320 }} />}>
            <TestimonyList searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
      <section className="section section-mist" id="share" aria-labelledby="share-title">
        <div className="wrap split">
          <div className="split-copy">
            <SectionHead eyebrow="Share your testimony" title="Tell us what God has done" id="share-title" />
            <p className="lead">Your story can encourage someone else to believe.</p>
            <p className="assure"><LockIcon /> Every testimony is read by our team first. It is only published if you agree, and you can choose to stay anonymous. Your contact details are never shown.</p>
          </div>
          <TestimonyForm />
        </div>
      </section>
    </>
  );
}

async function TestimonyList({ searchParams }: Pick<PageProps<"/testimonies">, "searchParams">) {
  const { page } = await searchParams;
  const n = typeof page === "string" && /^\d{1,4}$/.test(page) ? Number(page) : 1;
  const list = await getTestimonies(false, n);
  if (!list.results.length) {
    return <EmptyState title="Testimonies coming soon">Be the first to share what God has done. Use the form below.</EmptyState>;
  }
  return (
    <>
      <ul className="testimony-grid">
        {list.results.map((t) => (
          <li key={t.id} className="testimony-card">
            {t.video_id ? <YouTubeLite id={t.video_id} title={t.title || `Testimony from ${t.name}`} /> : <QuoteIcon className="testimony-quote" />}
            {t.title && <h3>{t.title}</h3>}
            <p>{t.body}</p>
            <span className="testimony-name">{t.name}</span>
          </li>
        ))}
      </ul>
      <Pager page={list.page} pages={list.pages} path="/testimonies" params={{}} />
    </>
  );
}
