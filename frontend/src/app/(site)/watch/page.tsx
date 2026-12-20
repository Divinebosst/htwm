import type { Metadata } from "next";
import Link from "next/link";
import SermonCard from "@/components/SermonCard";
import WatchLive from "@/components/WatchLive";
import { FacebookIcon, YoutubeIcon } from "@/components/icons";
import { PageHero, SectionHead } from "@/components/ui";
import { getSermons, getServiceTimes, getSettings, getSiteContent } from "@/lib/api";
import { serviceTime } from "@/lib/format";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Watch live",
  description: "Join Heal The World Ministries International services live online, or watch recent sermons.",
  path: "/watch",
});

export default async function WatchPage() {
  const [content, services, settings, sermons] = await Promise.all([getSiteContent(), getServiceTimes(), getSettings(), getSermons()]);
  const offline = (
    <div className="offline-card">
      <h2>We&apos;re not live right now</h2>
      <p>Services are streamed live on YouTube and Facebook. Join us at the next one:</p>
      {services.length > 0 && (
        <ul className="offline-times">
          {services.map((s) => {
            const t = serviceTime(s.start_time);
            return <li key={s.id}><strong>{s.day_name}</strong> {t.time} {t.meridiem} · {s.title}</li>;
          })}
        </ul>
      )}
      <div className="btn-row">
        {settings.social.youtube && <a className="btn btn-primary" href={settings.social.youtube} target="_blank" rel="noopener"><YoutubeIcon /> YouTube</a>}
        {settings.social.facebook && <a className="btn btn-ghost" href={settings.social.facebook} target="_blank" rel="noopener"><FacebookIcon /> Facebook</a>}
      </div>
    </div>
  );
  return (
    <>
      <PageHero eyebrow="Watch online" title="Church" accent="wherever you are"
        lead="Worship with us live, or catch up on recent sermons." />
      <section className="section-sm">
        <div className="wrap narrow-wide">
          <WatchLive initial={content.live} offline={offline} />
        </div>
      </section>
      {sermons.results.length > 0 && (
        <section className="section-sm section-mist">
          <div className="wrap">
            <SectionHead title="Recent sermons" link={{ href: "/sermons", label: "All sermons" }} />
            <ul className="card-grid">
              {sermons.results.slice(0, 3).map((s) => <li key={s.slug}><SermonCard sermon={s} /></li>)}
            </ul>
          </div>
        </section>
      )}
      <p className="wrap muted small-note">Can&apos;t see the video? <Link href="/contact">Let us know</Link>.</p>
    </>
  );
}
