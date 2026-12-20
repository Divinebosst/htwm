import type { Metadata } from "next";
import Link from "next/link";
import LeadersPhoto from "@/components/LeadersPhoto";
import { ArrowIcon, HealingIcon, SparkleIcon, UnlockIcon } from "@/components/icons";
import { PageHero, Paragraphs, SectionHead } from "@/components/ui";
import { getLeaders, getSiteContent } from "@/lib/api";
import { lowerFirst } from "@/lib/format";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "About us",
  description:
    "Heal The World Ministries International, home of Omega Family Church, led by Apostle Chrispen Mahovo and Prophetess Yvonne Mahovo. Our mission, vision and what we believe.",
  path: "/about",
});

const PILLARS = [
  { Icon: HealingIcon, title: "Healings", verse: "He sent his word, and healed them, and delivered them from their destructions.", ref: "Psalm 107:20" },
  { Icon: SparkleIcon, title: "Miracles", verse: "Jesus Christ the same yesterday, and to day, and for ever.", ref: "Hebrews 13:8" },
  { Icon: UnlockIcon, title: "Deliverances", verse: "If the Son therefore shall make you free, ye shall be free indeed.", ref: "John 8:36" },
];

export default async function AboutPage() {
  const [{ about }, leaders] = await Promise.all([getSiteContent(), getLeaders()]);
  return (
    <>
      <PageHero eyebrow="About us" title="Heal The World" accent="Ministries International"
        lead="Home of Omega Family Church. Changing lives, reviving nations." />

      <section className="about section" aria-labelledby="who-title">
        <div className="wrap about-grid">
          <LeadersPhoto />
          <div className="about-copy">
            <p className="eyebrow">Who we are</p>
            <h2 id="who-title">{about.welcome_heading}</h2>
            {about.welcome.map((p, i) => (
              <p key={i} className={i === 0 ? "lead" : undefined}>{p}</p>
            ))}
            {about.mission && <p>Our mission is in our name: {lowerFirst(about.mission)}</p>}
            <dl className="vision">
              <div><dt>Our vision</dt><dd>{about.vision}</dd></div>
              <div><dt>Our church</dt><dd>Omega Family Church</dd></div>
            </dl>
            {leaders.length > 0 && (
              <p className="leader-links">
                {leaders.map((l) => (
                  <Link key={l.slug} className="link-arrow" href={`/leaders/${l.slug}`}>
                    {`${l.title} ${l.name}`.trim()} <ArrowIcon />
                  </Link>
                ))}
              </p>
            )}
          </div>
        </div>
      </section>

      {about.history.length > 0 && (
        <section className="section section-mist reveal" aria-labelledby="story-title">
          <div className="wrap narrow">
            <SectionHead eyebrow="Our story" title="How it began" id="story-title" />
            <Paragraphs items={about.history} />
          </div>
        </section>
      )}

      <section className={`section reveal${about.history.length ? "" : " section-mist"}`} aria-labelledby="believe-title">
        <div className="wrap">
          <SectionHead eyebrow="What we believe" title="Jesus Christ, the same yesterday, today and for ever" id="believe-title" />
          {about.beliefs.length > 0 && (
            <ol className="belief-list">
              {about.beliefs.map((b, i) => <li key={i}>{b}</li>)}
            </ol>
          )}
          <ul className="pillars pillars-row" aria-label="What we believe God for">
            {PILLARS.map(({ Icon, title, verse, ref }) => (
              <li className="pillar" key={title}>
                <span className="mark"><Icon /></span>
                <h3>{title}</h3>
                <blockquote>“{verse}”</blockquote>
                <cite>{ref}</cite>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cta-band reveal" aria-label="Visit us">
        <div className="wrap">
          <h2>Come as you are</h2>
          <p>Everyone is welcome. We would love to meet you this Sunday.</p>
          <div className="btn-row">
            <Link className="btn btn-gold" href="/visit">Plan your visit</Link>
            <Link className="btn btn-outline-light" href="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
