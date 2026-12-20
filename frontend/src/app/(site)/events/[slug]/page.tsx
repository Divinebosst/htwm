import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import Countdown from "@/components/Countdown";
import { DateTile, EventMeta } from "@/components/Events";
import JsonLd from "@/components/JsonLd";
import Share from "@/components/Share";
import Rays from "@/components/Rays";
import { ArrowIcon, CalendarIcon, DirectionsIcon, DownloadIcon } from "@/components/icons";
import { getEvent, getSettings, getUpcomingEvents } from "@/lib/api";
import { directionsUrl, googleCalendarUrl, longDate, telHref } from "@/lib/format";
import { mediaPath, pageMetadata, siteUrl } from "@/lib/site";

// Prerender the upcoming events at build time. Events added later are
// rendered on their first visit and then cached.
export async function generateStaticParams() {
  const events = await getUpcomingEvents();
  return events.length ? events.map((e) => ({ slug: e.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return { title: "Event not found" };
  return pageMetadata({
    title: event.title,
    description: event.summary,
    path: `/events/${event.slug}`,
    image: mediaPath(event.image_url),
  });
}

export default function EventPage({ params }: PageProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<EventLoading />}>
      <EventDetail params={params} />
    </Suspense>
  );
}

async function EventDetail({ params }: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getEvent(slug), getSettings()]);
  if (!event) notFound();
  // An old address (e.g. one starting "sample-"): send people to the event's current address
  if (event.slug !== slug) permanentRedirect(`/events/${event.slug}`);

  const tz = settings.time_zone;
  const phone = settings.phones[0];
  const paragraphs = event.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const url = `${siteUrl()}/events/${event.slug}`;
  const directions = directionsUrl(event.location, event.maps_url);
  const shareText = `${event.title}\n${longDate(event.starts_at, tz)}${event.location ? ` · ${event.location}` : ""}`;
  const past = event.status === "past";

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Event", name: event.title, description: event.summary,
        startDate: event.starts_at, ...(event.ends_at ? { endDate: event.ends_at } : {}),
        eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: event.location || "Omega Family Church", address: event.location || settings.address || "Zimbabwe" },
        organizer: { "@type": "Organization", name: settings.church_name, url: siteUrl() },
        ...(event.image_url ? { image: `${siteUrl()}${event.image_url}` } : {}), url,
      }} />
      <section className="page-hero event-hero" aria-labelledby="event-title">
        <Rays variant="page" />
        <div className="wrap">
          <Link className="back-link" href="/events">
            <ArrowIcon /> All events
          </Link>
          <p className="eyebrow">
            {event.status === "ongoing" ? <span className="chip chip-live"><span className="live-dot" aria-hidden />Happening now</span>
              : past ? "Past event" : event.category_label}
          </p>
          <h1 id="event-title">{event.title}</h1>
          <EventMeta event={event} tz={tz} />
          {event.show_countdown && event.status === "upcoming" && <Countdown to={event.starts_at} />}
          {!past && (
            <div className="event-actions">
              {event.registration_url && (
                <a className="btn btn-gold" href={event.registration_url} target="_blank" rel="noopener">Register</a>
              )}
              <a className="btn btn-primary" href={googleCalendarUrl(event)} target="_blank" rel="noopener">
                <CalendarIcon /> Google Calendar
              </a>
              <a className="btn btn-ghost" href={`/api/events/${event.slug}/ics`} download>
                <DownloadIcon /> Phone / Outlook
              </a>
              {directions && (
                <a className="btn btn-ghost" href={directions} target="_blank" rel="noopener"><DirectionsIcon /> Directions</a>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="wrap event-body">
        <div className="prose">
          {event.image_url && (
            // Uploaded in the admin (resized on upload)
            // eslint-disable-next-line @next/next/no-img-element
            <img className="event-image" src={mediaPath(event.image_url) ?? ""} alt={`Poster: ${event.title}`} />
          )}
          <p className="lead">{event.summary}</p>
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <Share url={url} text={shareText} label="Share this event" />
        </div>
        <aside className="event-aside">
          <div className="card">
            <div className="save-date">
              <DateTile iso={event.starts_at} tz={tz} />
              <div>
                <h3>{past ? "This event has ended" : "Save the date"}</h3>
                <p>{longDate(event.starts_at, tz)}</p>
              </div>
            </div>
          </div>
          {event.branch && (
            <div className="card">
              <h3>Hosted by</h3>
              <p><Link href={`/branches/${event.branch.slug}`}>{event.branch.name}</Link></p>
            </div>
          )}
          {(event.location || phone) && (
            <div className="card">
              <h3>Where</h3>
              {event.location && <p>{event.location}</p>}
              {directions && <a className="link-arrow" href={directions} target="_blank" rel="noopener">Get directions <ArrowIcon /></a>}
              {phone && <p>Need help finding us? Call <a href={telHref(phone)}>{phone}</a>.</p>}
            </div>
          )}
          <Link className="link-arrow" href="/events">
            See all events <ArrowIcon />
          </Link>
        </aside>
      </div>
    </>
  );
}

function EventLoading() {
  return (
    <section className="page-hero" aria-busy="true">
      <div className="wrap">
        <div className="skeleton" style={{ height: 28, width: 160 }} />
        <div className="skeleton" style={{ height: 72, maxWidth: 560 }} />
        <div className="skeleton" style={{ height: 24, maxWidth: 380 }} />
      </div>
    </section>
  );
}
