import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/JsonLd";
import PostCard from "@/components/PostCard";
import Share from "@/components/Share";
import { ArrowIcon } from "@/components/icons";
import { RichText, SectionHead, niceDate } from "@/components/ui";
import { getPost, getPosts } from "@/lib/api";
import { mediaPath, pageMetadata, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  const { results } = await getPosts();
  return results.length ? results.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/devotionals/[slug]">): Promise<Metadata> {
  const p = await getPost((await params).slug);
  if (!p) return { title: "Not found" };
  return pageMetadata({ title: p.title, description: p.summary || `${p.kind_label}: ${p.title}`, path: `/devotionals/${p.slug}`, image: mediaPath(p.image_url) });
}

export default function PostPage({ params }: PageProps<"/devotionals/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 480 }} /></div>}>
      <PostDetail params={params} />
    </Suspense>
  );
}

async function PostDetail({ params }: Pick<PageProps<"/devotionals/[slug]">, "params">) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  const url = `${siteUrl()}/devotionals/${p.slug}`;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, datePublished: p.publish_at,
        ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
        publisher: { "@type": "Organization", name: "Heal The World Ministries International" },
        ...(p.image_url ? { image: `${siteUrl()}${p.image_url}` } : {}) }} />
      <article className="section-sm article" aria-labelledby="post-title">
        <div className="wrap narrow">
          <Link className="back-link" href="/devotionals"><ArrowIcon /> Devotionals &amp; news</Link>
          <p className="eyebrow">{p.kind_label}{p.topic ? ` · ${p.topic}` : ""}</p>
          <h1 id="post-title" className="detail-title">{p.title}</h1>
          <p className="muted">{niceDate(p.publish_at)}{p.author ? ` · ${p.author}` : ""}</p>
          {p.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="article-image" src={p.image_url} alt="" />
          )}
          {p.scripture_text && (
            <blockquote className="scripture verse-box">“{p.scripture_text}”{p.scripture_ref && <cite>{p.scripture_ref}</cite>}</blockquote>
          )}
          <RichText blocks={p.body} />
          <Share url={url} text={p.title} />
        </div>
      </article>
      {p.more.length > 0 && (
        <section className="section-sm section-mist">
          <div className="wrap">
            <SectionHead title={`More ${p.kind_label.toLowerCase()}`} link={{ href: `/devotionals?kind=${p.kind}`, label: "See all" }} />
            <ul className="card-grid">{p.more.map((m) => <li key={m.slug}><PostCard post={m} /></li>)}</ul>
          </div>
        </section>
      )}
    </>
  );
}
