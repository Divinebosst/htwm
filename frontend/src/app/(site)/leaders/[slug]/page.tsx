import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import logo from "@/assets/logo.png";
import JsonLd from "@/components/JsonLd";
import { ArrowIcon } from "@/components/icons";
import { Paragraphs } from "@/components/ui";
import { getLeader, getLeaders } from "@/lib/api";
import { pageMetadata, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  const leaders = await getLeaders();
  return leaders.length ? leaders.map((l) => ({ slug: l.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/leaders/[slug]">): Promise<Metadata> {
  const leader = await getLeader((await params).slug);
  if (!leader) return { title: "Leader not found" };
  const name = `${leader.title} ${leader.name}`.trim();
  return pageMetadata({
    title: name,
    description: leader.summary || `${name}, Heal The World Ministries International.`,
    path: `/leaders/${leader.slug}`,
    image: leader.photo_url,
  });
}

export default function LeaderPage({ params }: PageProps<"/leaders/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 480 }} /></div>}>
      <LeaderProfile params={params} />
    </Suspense>
  );
}

async function LeaderProfile({ params }: Pick<PageProps<"/leaders/[slug]">, "params">) {
  const leader = await getLeader((await params).slug);
  if (!leader) notFound();
  const name = `${leader.title} ${leader.name}`.trim();
  return (
    <section className="section profile" aria-labelledby="leader-name">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Person", name, jobTitle: leader.role || leader.title,
        worksFor: { "@type": "Church", name: "Heal The World Ministries International", url: siteUrl() },
        ...(leader.photo_url ? { image: `${siteUrl()}${leader.photo_url}` } : {}) }} />
      <div className="wrap">
        <Link className="back-link" href="/about#leaders"><ArrowIcon /> Our leaders</Link>
        <div className="profile-grid">
          <figure className="profile-photo">
            {leader.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={leader.photo_url} alt={name} />
            ) : <Image src={logo} alt="" width={180} />}
          </figure>
          <div className="profile-copy">
            <p className="eyebrow">{leader.title}</p>
            <h1 id="leader-name">{leader.name}</h1>
            {leader.role && <p className="profile-role">{leader.role}</p>}
            {leader.summary && <p className="lead">{leader.summary}</p>}
            {leader.biography.length > 0 && <Paragraphs items={leader.biography} />}
            {leader.ministry.length > 0 && (
              <div className="profile-block">
                <h2>Ministry</h2>
                <Paragraphs items={leader.ministry} />
              </div>
            )}
            <div className="btn-row">
              <Link className="btn btn-primary" href="/sermons">Sermons</Link>
              <Link className="btn btn-ghost" href="/visit">Plan your visit</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
