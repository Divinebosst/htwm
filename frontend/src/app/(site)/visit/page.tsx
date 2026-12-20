import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import MapEmbed from "@/components/MapEmbed";
import { EnquiryForm } from "@/components/forms";
import { ChurchIcon, ClockIcon, DirectionsIcon, HeartIcon, PhoneIcon, PinIcon, TruckIcon, UsersIcon, WhatsAppIcon } from "@/components/icons";
import { PageHero, Paragraphs, SectionHead } from "@/components/ui";
import { getServiceTimes, getSettings, getSiteContent } from "@/lib/api";
import { directionsUrl, serviceTime, telHref, whatsappChat } from "@/lib/format";
import { churchJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Plan your visit",
  description:
    "Service times, directions and what to expect at Omega Family Church, Heal The World Ministries International. Everyone is welcome.",
  path: "/visit",
});

export default async function VisitPage() {
  const [content, services, settings] = await Promise.all([getSiteContent(), getServiceTimes(), getSettings()]);
  const { visit } = content;
  const phone = settings.phones[0];
  const directions = directionsUrl(settings.address, settings.maps_url);
  const extras = [
    { title: "What to expect", Icon: ChurchIcon, text: visit.what_to_expect },
    { title: "Parking", Icon: TruckIcon, text: visit.parking },
    { title: "Children", Icon: UsersIcon, text: visit.children },
    { title: "Accessibility", Icon: HeartIcon, text: visit.accessibility },
  ].filter((x) => x.text.length > 0);

  return (
    <>
      <JsonLd data={churchJsonLd(settings, services)} />
      <PageHero eyebrow="Plan your visit" title="We'd love to" accent="meet you" lead={visit.intro}>
        <div className="btn-row">
          {directions && <a className="btn btn-primary" href={directions} target="_blank" rel="noopener"><DirectionsIcon /> Get directions</a>}
          {settings.whatsapp && (
            <a className="btn btn-wa" href={whatsappChat(settings.whatsapp, "Hello, I'm planning to visit Omega Family Church.")} target="_blank" rel="noopener">
              <WhatsAppIcon /> WhatsApp us
            </a>
          )}
        </div>
      </PageHero>

      <section className="section-sm" aria-labelledby="times-title">
        <div className="wrap visit-grid">
          <div>
            <SectionHead eyebrow="When" title="Service times" id="times-title" />
            {services.length ? (
              <ul className="service-list cols-1">
                {services.map((s) => {
                  const t = serviceTime(s.start_time);
                  return (
                    <li className="service" key={s.id}>
                      <span className="day">{s.day_name}</span>
                      <span className="time">{t.time}<small>{t.meridiem}</small></span>
                      <h3>{s.title}</h3>
                      {s.description && <p>{s.description}</p>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted">Service times will be posted here soon.</p>
            )}
          </div>
          <div className="visit-where">
            <SectionHead eyebrow="Where" title="Finding us" />
            <div className="info-card">
              {settings.address ? (
                <p className="info-line"><PinIcon /> <span className="pre">{settings.address}</span></p>
              ) : (
                <p className="info-line"><PinIcon /> <span>Call or WhatsApp us and we will send you directions.</span></p>
              )}
              {phone && <p className="info-line"><PhoneIcon /> <a href={telHref(phone)}>{phone}</a></p>}
              <p className="info-line"><ClockIcon /> <span>Please arrive a few minutes early so we can welcome you.</span></p>
              {directions && <a className="btn btn-ghost btn-sm" href={directions} target="_blank" rel="noopener"><DirectionsIcon /> Open in Google Maps</a>}
            </div>
            <MapEmbed address={settings.address} title="Map showing Omega Family Church" />
          </div>
        </div>
      </section>

      {extras.length > 0 && (
        <section className="section section-mist reveal" aria-labelledby="expect-title">
          <div className="wrap">
            <SectionHead eyebrow="Your first visit" title="Good to know" id="expect-title" />
            <ul className="info-grid">
              {extras.map(({ title, Icon, text }) => (
                <li key={title} className="info-tile">
                  <span className="info-icon"><Icon /></span>
                  <h3>{title}</h3>
                  <Paragraphs items={text} className="info-text" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {visit.faqs.length > 0 && (
        <section className="section faq reveal" aria-labelledby="faq-title">
          <div className="wrap faq-grid">
            <div className="in-person">
              <p className="eyebrow">Questions</p>
              <h2 id="faq-title">Frequently asked</h2>
              <p>Anything else? <Link href="/contact">Contact us</Link> and we will gladly help.</p>
            </div>
            <div className="faq-list">
              {visit.faqs.map((f, i) => (
                <details key={i} open={i === 0}>
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section reveal" aria-labelledby="tell-title">
        <div className="wrap split">
          <div className="split-copy">
            <p className="eyebrow">Let us know you&apos;re coming</p>
            <h2 id="tell-title">We&apos;ll look out for you</h2>
            <p className="lead">Tell us when you plan to come and we will make sure someone is there to welcome you and answer your questions.</p>
          </div>
          <EnquiryForm kind="visit" askDate submitLabel="Let us know" />
        </div>
      </section>
    </>
  );
}
