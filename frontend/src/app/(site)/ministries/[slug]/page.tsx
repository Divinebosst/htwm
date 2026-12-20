import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/forms";
import { ArrowIcon, ClockIcon, UserIcon } from "@/components/icons";
import { Paragraphs } from "@/components/ui";
import { getMinistries, getMinistry } from "@/lib/api";
import { mediaPath, pageMetadata } from "@/lib/site";

export async function generateStaticParams() {
  const all = await getMinistries();
  return all.length ? all.map((m) => ({ slug: m.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/ministries/[slug]">): Promise<Metadata> {
  const m = await getMinistry((await params).slug);
  if (!m) return { title: "Ministry not found" };
  return pageMetadata({ title: m.name, description: m.summary, path: `/ministries/${m.slug}`, image: mediaPath(m.image_url) });
}

export default function MinistryPage({ params }: PageProps<"/ministries/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 480 }} /></div>}>
      <MinistryDetail params={params} />
    </Suspense>
  );
}

async function MinistryDetail({ params }: Pick<PageProps<"/ministries/[slug]">, "params">) {
  const m = await getMinistry((await params).slug);
  if (!m) notFound();
  return (
    <section className="section-sm" aria-labelledby="ministry-title">
      <div className="wrap">
        <Link className="back-link" href="/ministries"><ArrowIcon /> All ministries</Link>
        <div className="detail-grid">
          <div className="detail-main">
            {m.image_url && (
              <div className="detail-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.image_url} alt={m.name} />
              </div>
            )}
            <p className="eyebrow">Ministry</p>
            <h1 id="ministry-title" className="detail-title">{m.name}</h1>
            <p className="lead">{m.summary}</p>
            <Paragraphs items={m.description} />
          </div>
          <aside className="detail-aside">
            {(m.leader_name || m.meeting_times.length > 0) && (
              <div className="info-card">
                {m.leader_name && <p className="info-line"><UserIcon /> <span><strong>Led by</strong><br />{m.leader_name}</span></p>}
                {m.meeting_times.length > 0 && (
                  <div className="info-line"><ClockIcon /> <span><strong>When we meet</strong>{m.meeting_times.map((t) => <span key={t} className="block">{t}</span>)}</span></div>
                )}
              </div>
            )}
            <EnquiryForm kind="ministry" ministry={m.slug} title={`Join the ${m.name}`} submitLabel="I'm interested"
              intro="Leave your details and someone from the ministry will contact you." />
          </aside>
        </div>
      </div>
    </section>
  );
}
