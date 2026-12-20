import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/JsonLd";
import SermonCard from "@/components/SermonCard";
import Share from "@/components/Share";
import YouTubeLite from "@/components/YouTubeLite";
import { ArrowIcon, DownloadIcon, HeadphonesIcon } from "@/components/icons";
import { SectionHead, niceDate } from "@/components/ui";
import { getSermon, getSermons } from "@/lib/api";
import { mediaPath, pageMetadata, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  const { results } = await getSermons();
  return results.length ? results.map((s) => ({ slug: s.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/sermons/[slug]">): Promise<Metadata> {
  const sermon = await getSermon((await params).slug);
  if (!sermon) return { title: "Sermon not found" };
  return pageMetadata({
    title: sermon.title,
    description: sermon.summary || `${sermon.title}${sermon.speaker ? ` by ${sermon.speaker}` : ""}.`,
    path: `/sermons/${sermon.slug}`,
    image: sermon.thumbnail_url?.startsWith("/") ? mediaPath(sermon.thumbnail_url) : sermon.thumbnail_url,
  });
}

export default function SermonPage({ params }: PageProps<"/sermons/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 520 }} /></div>}>
      <SermonDetail params={params} />
    </Suspense>
  );
}

async function SermonDetail({ params }: Pick<PageProps<"/sermons/[slug]">, "params">) {
  const sermon = await getSermon((await params).slug);
  if (!sermon) notFound();
  const url = `${siteUrl()}/sermons/${sermon.slug}`;
  const meta = [sermon.speaker, niceDate(sermon.preached_on), sermon.scripture].filter(Boolean).join(" · ");
  return (
    <>
      {sermon.video_id && (
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "VideoObject", name: sermon.title,
          description: sermon.summary || sermon.title, uploadDate: sermon.preached_on,
          thumbnailUrl: sermon.thumbnail_url?.startsWith("/") ? `${siteUrl()}${sermon.thumbnail_url}` : sermon.thumbnail_url,
          embedUrl: `https://www.youtube.com/embed/${sermon.video_id}`, contentUrl: sermon.youtube_url,
        }} />
      )}
      <section className="section-sm sermon-detail" aria-labelledby="sermon-title">
        <div className="wrap">
          <Link className="back-link" href="/sermons"><ArrowIcon /> All sermons</Link>
          <div className="sermon-layout">
            <div className="sermon-main">
              {sermon.video_id && <YouTubeLite id={sermon.video_id} title={sermon.title} thumbnail={sermon.thumbnail_url} />}
              {sermon.audio_src && (
                <div className="audio-card">
                  <span className="info-icon"><HeadphonesIcon /></span>
                  <div>
                    <strong>Listen to this sermon</strong>
                    <audio controls preload="none" src={sermon.audio_src}>
                      <a href={sermon.audio_src}>Download the audio</a>
                    </audio>
                  </div>
                  <a className="share-btn" href={sermon.audio_src} download aria-label="Download the audio"><DownloadIcon /></a>
                </div>
              )}
            </div>
            <div className="sermon-info">
              <p className="eyebrow">{[sermon.series, sermon.topic].filter(Boolean).join(" · ") || "Sermon"}</p>
              <h1 id="sermon-title">{sermon.title}</h1>
              <p className="muted">{meta}</p>
              {sermon.summary && <p className="lead">{sermon.summary}</p>}
              {sermon.description.map((p, i) => <p key={i}>{p}</p>)}
              <Share url={url} text={sermon.title} label="Share this sermon" />
            </div>
          </div>
        </div>
      </section>
      {sermon.related.length > 0 && (
        <section className="section-sm section-mist">
          <div className="wrap">
            <SectionHead title="More sermons" link={{ href: "/sermons", label: "All sermons" }} />
            <ul className="card-grid">
              {sermon.related.map((s) => <li key={s.slug}><SermonCard sermon={s} /></li>)}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
