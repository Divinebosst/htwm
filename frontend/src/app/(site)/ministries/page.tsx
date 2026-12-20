import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { EmptyState, PageHero } from "@/components/ui";
import { getMinistries } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Ministries",
  description: "Children, youth, women, men, worship, prayer and outreach ministries at Omega Family Church. Find your place to grow and serve.",
  path: "/ministries",
});

export default async function MinistriesPage() {
  const ministries = await getMinistries();
  return (
    <>
      <PageHero eyebrow="Get connected" title="Our" accent="ministries"
        lead="There is a place for everyone in God's house: to grow, to serve and to belong." />
      <section className="section-sm">
        <div className="wrap">
          {ministries.length ? (
            <ul className="card-grid">
              {ministries.map((m) => (
                <li key={m.slug}>
                  <Link className="media-card" href={`/ministries/${m.slug}`}>
                    <span className="media-card-img">
                      {m.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.image_url} alt="" loading="lazy" decoding="async" />
                      ) : <span className="media-card-mark"><Image src={logo} alt="" width={64} /></span>}
                    </span>
                    <span className="media-card-body">
                      <strong>{m.name}</strong>
                      <span>{m.summary}</span>
                      {m.meeting_times[0] && <span className="media-card-meta">{m.meeting_times[0]}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Ministries are being added" action={<Link className="btn btn-primary" href="/contact">Ask us about getting involved</Link>}>
              Details of our ministries will appear here soon. In the meantime, the church office will gladly help you find your place.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
