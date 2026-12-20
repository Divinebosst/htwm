import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import leadersPhoto from "@/assets/leaders.jpg";
import logo from "@/assets/logo.png";
import { ArrowIcon, HealingIcon, SparkleIcon, UnlockIcon } from "@/components/icons";
import { PageHero, Paragraphs, SectionHead } from "@/components/ui";
import { getLeaders, getSiteContent } from "@/lib/api";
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

      <section className="section" aria-labelledby="who-title">
        <div className="wrap welcome-grid">
          <div className="welcome-copy">
            <p className="eyebrow">Who we are</p>
            <h2 id="who-title">{about.welcome_heading}</h2>
            <Paragraphs items={about.welcome} />
          </div>
          <dl className="vision-card">
            <div><dt>Our vision</dt><dd>{about.vision}</dd></div>
            <div><dt>Our mission</dt><dd className="small">{about.mission}</dd></div>
            <div><dt>Our church</dt><dd>Omega Family Church</dd></div>
          </dl>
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

      <section className="section section-mist reveal" id="leaders" aria-labelledby="leaders-title">
        <div className="wrap">
          <SectionHead eyebrow="Our leaders" title="Meet our leaders" id="leaders-title" />
          {leaders.length > 0 ? (
            <ul className="leader-grid">
              {leaders.map((l) => (
                <li key={l.slug}>
                  <Link className="leader-card" href={`/leaders/${l.slug}`}>
                    <span className="leader-photo">
                      {l.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.photo_url} alt={`${l.title} ${l.name}`.trim()} loading="lazy" />
                      ) : <Image src={logo} alt="" width={120} />}
                    </span>
                    <span className="leader-text">
                      <span className="eyebrow">{l.title}</span>
                      <strong>{l.name}</strong>
                      {l.role && <span className="leader-role">{l.role}</span>}
                      {l.summary && <span className="leader-summary">{l.summary}</span>}
                      <span className="link-arrow">Read profile <ArrowIcon /></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="leaders-duo">
              <figure className="leaders-photo arch-only">
                <div className="arch">
                  <Image src={leadersPhoto} placeholder="blur" sizes="(max-width: 860px) 90vw, 420px"
                    alt="Apostle Chrispen Mahovo standing beside Prophetess Yvonne Mahovo, both dressed in purple" />
                </div>
              </figure>
              <div className="leaders-copy">
                <ul className="leaders-names">
                  <li><div className="leaders-name"><span>Apostle</span><strong>Chrispen Mahovo</strong></div></li>
                  <li><div className="leaders-name"><span>Prophetess</span><strong>Yvonne Mahovo</strong></div></li>
                </ul>
                <p className="muted">Leading Heal The World Ministries International and Omega Family Church.</p>
              </div>
            </div>
          )}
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
