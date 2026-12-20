import type { Metadata } from "next";
import Link from "next/link";
import MapEmbed from "@/components/MapEmbed";
import { EnquiryForm } from "@/components/forms";
import { DirectionsIcon, FacebookIcon, MailIcon, PhoneIcon, PinIcon, WhatsAppIcon, YoutubeIcon } from "@/components/icons";
import { PageHero } from "@/components/ui";
import { getSettings } from "@/lib/api";
import { directionsUrl, telHref, whatsappChat } from "@/lib/format";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Contact us",
  description: "Call, WhatsApp, email or visit Heal The World Ministries International, Omega Family Church.",
  path: "/contact",
});

export default async function ContactPage() {
  const s = await getSettings();
  const directions = directionsUrl(s.address, s.maps_url);
  return (
    <>
      <PageHero eyebrow="Contact us" title="We're here" accent="to help"
        lead="Call or WhatsApp the church office, send us a message, or come and see us." />
      <section className="section-sm">
        <div className="wrap contact-grid">
          {s.phones.map((p) => (
            <a key={p} className="contact-card" href={telHref(p)}>
              <span className="info-icon"><PhoneIcon /></span>
              <strong>Call</strong><span>{p}</span>
            </a>
          ))}
          {s.whatsapp && (
            <a className="contact-card" href={whatsappChat(s.whatsapp, "Hello, I found you on the website.")} target="_blank" rel="noopener">
              <span className="info-icon wa"><WhatsAppIcon /></span>
              <strong>WhatsApp</strong><span>Chat with the church office</span>
            </a>
          )}
          {s.email && (
            <a className="contact-card" href={`mailto:${s.email}`}>
              <span className="info-icon"><MailIcon /></span>
              <strong>Email</strong><span>{s.email}</span>
            </a>
          )}
          {(s.address || directions) && (
            <a className="contact-card" href={directions || "/visit"} target={directions ? "_blank" : undefined} rel="noopener">
              <span className="info-icon"><PinIcon /></span>
              <strong>Visit</strong><span className="pre">{s.address || "Get directions"}</span>
            </a>
          )}
        </div>
      </section>
      <section className="section-sm">
        <div className="wrap split">
          <div className="split-copy">
            <p className="eyebrow">Send a message</p>
            <h2>Ask us anything</h2>
            <p className="lead">For prayer, use the <Link href="/prayer">prayer request form</Link>. For anything else, send us a message and we will reply.</p>
            <div className="footer-social on-light">
              {s.social.facebook && <a href={s.social.facebook} target="_blank" rel="noopener" aria-label="Facebook"><FacebookIcon /></a>}
              {s.social.youtube && <a href={s.social.youtube} target="_blank" rel="noopener" aria-label="YouTube"><YoutubeIcon /></a>}
              {directions && <a href={directions} target="_blank" rel="noopener" aria-label="Directions"><DirectionsIcon /></a>}
            </div>
          </div>
          <EnquiryForm kind="general" submitLabel="Send message" />
        </div>
      </section>
      {s.address && (
        <section className="section-sm"><div className="wrap"><MapEmbed address={s.address} title="Map showing the church" /></div></section>
      )}
    </>
  );
}
