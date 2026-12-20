import type { Metadata } from "next";
import { AlbumGrid } from "@/components/Gallery";
import { EmptyState, PageHero } from "@/components/ui";
import { getAlbums } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Photos & videos",
  description: "Photos and videos from crusades, conferences and services at Heal The World Ministries International.",
  path: "/gallery",
});

export default async function GalleryPage() {
  const albums = await getAlbums();
  return (
    <>
      <PageHero eyebrow="Gallery" title="Photos" accent="& videos" lead="Moments from crusades, conferences and church life." />
      <section className="section-sm">
        <div className="wrap">
          {albums.length ? <AlbumGrid albums={albums} /> : (
            <EmptyState title="Albums coming soon">Photos and videos from our services and events will appear here.</EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
