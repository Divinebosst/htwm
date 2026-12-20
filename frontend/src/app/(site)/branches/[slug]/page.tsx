import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/components/JsonLd";
import MapEmbed from "@/components/MapEmbed";
import { EnquiryForm } from "@/components/forms";
import { ArrowIcon, ClockIcon, DirectionsIcon, MailIcon, PhoneIcon, PinIcon, UserIcon, WhatsAppIcon } from "@/components/icons";
import { Paragraphs } from "@/components/ui";
import { getBranch, getBranches } from "@/lib/api";
import { directionsUrl, eventWhen, telHref, whatsappChat } from "@/lib/format";
import { mediaPath, pageMetadata } from "@/lib/site";

export async function generateStaticParams() {
  const all = await getBranches();
  return all.length ? all.map((b) => ({ slug: b.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/branches/[slug]">): Promise<Metadata> {
  const b = await getBranch((await params).slug);
  if (!b) return { title: "Branch not found" };
  return pageMetadata({ title: b.name, description: `${b.name}, ${b.city}, ${b.country}. Service times, directions and contact details.`,
    path: `/branches/${b.slug}`, image: mediaPath(b.photo_url) });
}

export default function BranchPage({ params }: PageProps<"/branches/[slug]">) {
  return (
    <Suspense fallback={<div className="wrap section"><div className="skeleton" style={{ height: 480 }} /></div>}>
      <BranchDetail params={params} />
    </Suspense>
  );
}

async function BranchDetail({ params }: Pick<PageProps<"/branches/[slug]">, "params">) {
  const b = await getBranch((await params).slug);
  if (!b) notFound();
  const directions = directionsUrl(b.address || `${b.name}, ${b.city}, ${b.country}`, b.maps_url);
  return (
    <section className="section-sm" aria-labelledby="branch-title">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Church", name: b.name,
        address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city, addressCountry: b.country },
        ...(b.phone ? { telephone: b.phone } : {}), ...(b.maps_url ? { hasMap: b.maps_url } : {}) }} />
      <div className="wrap">
        <Link className="back-link" href="/branches"><ArrowIcon /> All branches</Link>
        <div className="detail-grid">
          <div className="detail-main">
            {b.photo_url && (
              <div className="detail-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.photo_url} alt={b.name} />
              </div>
            )}
            <p className="eyebrow">{b.city}, {b.country}</p>
            <h1 id="branch-title" className="detail-title">{b.name}</h1>
            <Paragraphs items={b.description} />
            {b.events.length > 0 && (
              <div className="profile-block">
                <h2>Coming up at this branch</h2>
                <ul className="mini-events">
                  {b.events.map((e) => (
                    <li key={e.slug}><Link href={`/events/${e.slug}`}><strong>{e.title}</strong><span>{eventWhen(e.starts_at, e.ends_at, "Africa/Harare")}</span></Link></li>
                  ))}
                </ul>
              </div>
            )}
            <MapEmbed address={b.address ? `${b.address}, ${b.city}, ${b.country}` : ""} title={`Map showing ${b.name}`} />
          </div>
          <aside className="detail-aside">
            <div className="info-card">
              {b.address && <p className="info-line"><PinIcon /> <span className="pre">{b.address}</span></p>}
              {b.pastor_name && <p className="info-line"><UserIcon /> <span><strong>Pastor</strong><br />{b.pastor_name}</span></p>}
              {b.service_times.length > 0 && (
                <div className="info-line"><ClockIcon /> <span><strong>Service times</strong>{b.service_times.map((t) => <span key={t} className="block">{t}</span>)}</span></div>
              )}
              {b.phone && <p className="info-line"><PhoneIcon /> <a href={telHref(b.phone)}>{b.phone}</a></p>}
              {b.email && <p className="info-line"><MailIcon /> <a href={`mailto:${b.email}`}>{b.email}</a></p>}
              <div className="btn-row">
                {directions && <a className="btn btn-primary btn-sm" href={directions} target="_blank" rel="noopener"><DirectionsIcon /> Directions</a>}
                {b.whatsapp && <a className="btn btn-wa btn-sm" href={whatsappChat(b.whatsapp)} target="_blank" rel="noopener"><WhatsAppIcon /> WhatsApp</a>}
              </div>
            </div>
            <EnquiryForm kind="branch" branch={b.slug} title="Contact this branch" submitLabel="Send" />
          </aside>
        </div>
      </div>
    </section>
  );
}
