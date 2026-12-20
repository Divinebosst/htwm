import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlbumViewer } from "@/components/Gallery";
import Share from "@/components/Share";
import { ArrowIcon } from "@/components/icons";
import { niceDate } from "@/components/ui";
import { getAlbum, getAlbums } from "@/lib/api";
import { mediaPath, pageMetadata, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  const all = await getAlbums();
  return all.length ? all.map((a) => ({ slug: a.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/gallery/[slug]">): Promise<Metadata> {
  const a = await getAlbum((await params).slug);
  if (!a) return { title: "Album not found" };
  return pageMetadata({ title: a.title, description: a.description || `Photos: ${a.title}`, path: `/gallery/${a.slug}`, image: mediaPath(a.cover_url) });
}

export default function AlbumPage({ params }: PageProps<"/gallery/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 480 }} /></div>}>
      <AlbumDetail params={params} />
    </Suspense>
  );
}

async function AlbumDetail({ params }: Pick<PageProps<"/gallery/[slug]">, "params">) {
  const a = await getAlbum((await params).slug);
  if (!a) notFound();
  return (
    <section className="section-sm" aria-labelledby="album-title">
      <div className="wrap">
        <Link className="back-link" href="/gallery"><ArrowIcon /> All albums</Link>
        <div className="album-head">
          <div>
            <p className="eyebrow">{[a.category, a.happened_on && niceDate(a.happened_on)].filter(Boolean).join(" · ") || "Album"}</p>
            <h1 id="album-title" className="detail-title">{a.title}</h1>
            {a.description && <p className="lead">{a.description}</p>}
            {a.event && <Link className="link-arrow" href={`/events/${a.event.slug}`}>About the event <ArrowIcon /></Link>}
          </div>
          <Share url={`${siteUrl()}/gallery/${a.slug}`} text={a.title} />
        </div>
        <AlbumViewer items={a.items} title={a.title} />
      </div>
    </section>
  );
}
