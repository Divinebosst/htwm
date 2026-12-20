import Image from "next/image";
import Link from "next/link";
import leadersPhoto from "@/assets/leaders.jpg";
import logo from "@/assets/logo.png";
import { EventRow, FeaturedEvent, NoEvents } from "@/components/Events";
import JsonLd from "@/components/JsonLd";
import Rays from "@/components/Rays";
import YouTubeLite from "@/components/YouTubeLite";
import {
  ArrowIcon,
  FacebookIcon,
  GiftIcon,
  HealingIcon,
  HomeIcon,
  PlayIcon,
  PrayerIcon,
  QuoteIcon,
  SparkleIcon,
  UnlockIcon,
  WhatsAppIcon,
  YoutubeIcon,
} from "@/components/icons";
import { SectionHead, niceDate } from "@/components/ui";
import {
  type ChurchEvent,
  type ServiceTime,
  getLatestSermon,
  getLeaders,
  getMinistries,
  getServiceTimes,
  getSettings,
  getSiteContent,
  getTestimonies,
  getUpcomingEvents,
} from "@/lib/api";
import { dateTile, serviceTime, telHref, whatsappChat } from "@/lib/format";
import { churchJsonLd } from "@/lib/site";

export default function HomePage() {
  return (
    <>
      <Hero />
      <QuickLinks />
      <Welcome />
      <Leaders />
      <LatestSermon />
      <UpcomingEvents />
      <Ministries />
      <Testimonies />
      <PrayerBand />
      <GiveBand />
    </>
  );
}

/* ---------------------------------------------------------------- hero */

async function Hero() {
  const [content, services, events, settings] = await Promise.all([
    getSiteContent(), getServiceTimes(), getUpcomingEvents(6), getSettings(),
  ]);
  const { image_url: photo, image_alt: alt, video_id: video } = content.hero;
  const hasMedia = Boolean(photo || video);
  const next = events.find((e) => e.is_featured) ?? events[0];
  const live = content.live.live;

  return (
    <>
      <JsonLd data={churchJsonLd(settings, services)} />
      <section className={`hero${hasMedia ? " has-media" : ""}`} aria-labelledby="hero-title">
        <Rays variant="hero" />
        <div className="wrap">
          <p className="eyebrow hero-eyebrow">Omega Family Church</p>
          <div className="hero-copy">
            <h1 id="hero-title">
              Changing lives. <span className="line2">Reviving nations.</span>
            </h1>
            <p className="lead">{content.hero.intro}</p>
            <ul className="hero-pills" aria-label="Our ministry">
              <li>Healings</li>
              <li>Miracles</li>
              <li>Deliverances</li>
            </ul>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/visit">Plan your visit</Link>
              <Link className="btn btn-ghost btn-lg" href={live ? "/watch" : "/sermons"}>
                {live ? <><span className="live-dot red" aria-hidden /> Watch live now</> : <><PlayIcon /> Watch online</>}
              </Link>
            </div>
          </div>
          {hasMedia ? (
            <div className="hero-media">
              {video ? (
                <YouTubeLite id={video} title="Welcome to Heal The World Ministries" thumbnail={photo} />
              ) : (
                // Uploaded in the admin (already resized), so plain <img> with a fixed frame
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo!} alt={alt || "Worship at Omega Family Church"} fetchPriority="high" />
              )}
            </div>
          ) : (
            <VisitCard services={services} next={next} timeZone={settings.time_zone} phone={settings.phones[0]} />
          )}
        </div>
      </section>
      {hasMedia && <ServiceStrip services={services} next={next} timeZone={settings.time_zone} />}
    </>
  );
}

/* The arch card from the flier: this week's services and what's coming up. */
function VisitCard({ services, next, timeZone, phone }: {
  services: ServiceTime[];
  next?: ChurchEvent;
  timeZone: string;
  phone?: string;
}) {
  const when = next ? dateTile(next.starts_at, timeZone) : null;
  return (
    <aside className="visit-card" aria-labelledby="visit-title">
      <div className="visit-card-body">
        <span className="visit-badge"><Image src={logo} alt="" width={72} priority /></span>
        <h2 id="visit-title" className="eyebrow">Join us this week</h2>
        {services.length > 0 ? (
          <ul className="visit-times">
            {services.slice(0, 4).map((s) => {
              const t = serviceTime(s.start_time);
              return (
                <li key={s.id}>
                  <span className="day">{s.day_name}</span>
                  <span className="time">{t.time}<small>{t.meridiem}</small></span>
                  <span className="what">{s.title}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="visit-empty">
            Service times are coming soon.{phone && <> Call <a href={telHref(phone)}>{phone}</a> to find out more.</>}
          </p>
        )}
        <Link className="visit-more" href="/visit">Directions &amp; what to expect <ArrowIcon /></Link>
      </div>
      {next && (
        <Link className="visit-next" href={`/events/${next.slug}`}>
          <span className="label">
            {next.status === "ongoing" ? "Happening now" : next.is_featured ? "Don't miss" : "Next event"}
            {next.status !== "ongoing" && <> · {when?.weekday} {when?.day} {when?.month}</>}
          </span>
          <strong>{next.title}</strong>
          <ArrowIcon />
        </Link>
      )}
    </aside>
  );
}

/* When the hero has a photo, the week's services sit in a strip right under it. */
function ServiceStrip({ services, next, timeZone }: { services: ServiceTime[]; next?: ChurchEvent; timeZone: string }) {
  if (!services.length && !next) return null;
  const when = next ? dateTile(next.starts_at, timeZone) : null;
  return (
    <section className="service-strip" aria-label="Service times">
      <div className="wrap">
        <div className="strip-card">
          <p className="eyebrow strip-label">Join us<br />this week</p>
          <ul className="strip-times">
            {services.slice(0, 4).map((s) => {
              const t = serviceTime(s.start_time);
              return (
                <li key={s.id}>
                  <span className="day">{s.day_name}</span>
                  <span className="time">{t.time}<small>{t.meridiem}</small></span>
                  <span className="what">{s.title}</span>
                </li>
              );
            })}
          </ul>
          {next && (
            <Link className="strip-next" href={`/events/${next.slug}`}>
              <span>{next.status === "ongoing" ? "Happening now" : `Next · ${when?.weekday} ${when?.day} ${when?.month}`}</span>
              <strong>{next.title}</strong>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- quick links */

const ACTIONS = [
  { href: "/visit", cls: "ac-royal", Icon: HomeIcon, title: "New here?", text: "Service times, directions and what to expect on your first visit.", go: "Plan a visit" },
  { href: "/prayer", cls: "ac-violet", Icon: PrayerIcon, title: "Prayer request", text: "Tell us what you are believing God for. We will stand with you.", go: "Send a request" },
  { href: "/watch", cls: "ac-peri", Icon: PlayIcon, title: "Watch online", text: "Join our services live, or catch up on recent sermons.", go: "Watch now" },
  { href: "/give", cls: "ac-gold", Icon: GiftIcon, title: "Give", text: "Tithes, offerings, seeds and the building fund.", go: "Give now" },
];

function QuickLinks() {
  return (
    <section className="actions section-sm" aria-label="Get started">
      <div className="wrap">
        <div className="action-grid">
          {ACTIONS.map(({ href, cls, Icon, title, text, go }) => (
            <Link key={title} className={`action-card ${cls}`} href={href}>
              <span className="icon"><Icon /></span>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="go">{go} <ArrowIcon /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- welcome */

const PILLARS = [
  { Icon: HealingIcon, title: "Healings", verse: "He sent his word, and healed them, and delivered them from their destructions.", ref: "Psalm 107:20" },
  { Icon: SparkleIcon, title: "Miracles", verse: "Jesus Christ the same yesterday, and to day, and for ever.", ref: "Hebrews 13:8" },
  { Icon: UnlockIcon, title: "Deliverances", verse: "If the Son therefore shall make you free, ye shall be free indeed.", ref: "John 8:36" },
];

async function Welcome() {
  const { about } = await getSiteContent();
  return (
    <section className="section welcome reveal" id="about" aria-labelledby="welcome-title">
      <div className="wrap">
        <div className="welcome-grid">
          <div className="welcome-copy">
            <p className="eyebrow">Welcome to the family</p>
            <h2 id="welcome-title">{about.welcome_heading}</h2>
            {about.welcome.slice(0, 2).map((p, i) => (
              <p key={i} className={i === 0 ? "lead" : undefined}>{p}</p>
            ))}
            <Link className="link-arrow" href="/about">More about us <ArrowIcon /></Link>
          </div>
          <dl className="vision-card">
            <div><dt>Our vision</dt><dd>{about.vision}</dd></div>
            <div><dt>Our mission</dt><dd className="small">{about.mission}</dd></div>
            <div><dt>Our church</dt><dd>Omega Family Church</dd></div>
          </dl>
        </div>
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
  );
}

/* ---------------------------------------------------------------- leaders */

async function Leaders() {
  const leaders = await getLeaders();
  return (
    <section className="section section-mist reveal" id="leaders" aria-labelledby="leaders-title">
      <div className="wrap">
        {leaders.length > 0 ? (
          <>
            <SectionHead eyebrow="Meet our leaders" title="Leading with faith and compassion" id="leaders-title"
              link={{ href: "/about#leaders", label: "About our leaders" }} />
            <ul className="leader-grid">
              {leaders.map((l) => (
                <li key={l.slug}>
                  <Link className="leader-card" href={`/leaders/${l.slug}`}>
                    <span className="leader-photo">
                      {l.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.photo_url} alt={`${l.title} ${l.name}`.trim()} loading="lazy" />
                      ) : (
                        <Image src={logo} alt="" width={120} />
                      )}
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
          </>
        ) : (
          <div className="leaders-duo">
            <figure className="leaders-photo arch-only">
              <div className="arch">
                <Image
                  src={leadersPhoto}
                  alt="Apostle Chrispen Mahovo standing beside Prophetess Yvonne Mahovo, both dressed in purple"
                  placeholder="blur"
                  sizes="(max-width: 860px) 90vw, 420px"
                />
              </div>
            </figure>
            <div className="leaders-copy">
              <p className="eyebrow">Meet our leaders</p>
              <h2 id="leaders-title">Our senior leaders</h2>
              <ul className="leaders-names">
                <li><Link href="/about#leaders"><span>Apostle</span><strong>Chrispen Mahovo</strong></Link></li>
                <li><Link href="/about#leaders"><span>Prophetess</span><strong>Yvonne Mahovo</strong></Link></li>
              </ul>
              <Link className="link-arrow" href="/about#leaders">About our leaders <ArrowIcon /></Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- latest sermon + watch */

async function LatestSermon() {
  const [sermon, settings, content] = await Promise.all([getLatestSermon(), getSettings(), getSiteContent()]);
  const { social } = settings;
  return (
    <section className="watch" id="watch" aria-labelledby="watch-title">
      <Rays variant="band" />
      <div className="wrap">
        <div className="watch-copy">
          <p className="eyebrow">{sermon ? "Latest sermon" : "Watch online"}</p>
          {sermon ? (
            <>
              <h2 id="watch-title">{sermon.title}</h2>
              <p className="watch-meta">
                {[sermon.speaker, niceDate(sermon.preached_on), sermon.scripture].filter(Boolean).join(" · ")}
              </p>
              {sermon.video_id ? (
                <YouTubeLite id={sermon.video_id} title={sermon.title} thumbnail={sermon.thumbnail_url} />
              ) : sermon.summary ? (
                <p>{sermon.summary}</p>
              ) : null}
              <Link className="link-arrow light" href={`/sermons/${sermon.slug}`}>Sermon notes &amp; more <ArrowIcon /></Link>
            </>
          ) : (
            <>
              <h2 id="watch-title">Church wherever you are</h2>
              <p>
                Follow Apostle Chrispen Mahovo for sermons, live services and testimonies. Share them with someone who
                needs a touch from God today.
              </p>
            </>
          )}
        </div>
        <div className="watch-links">
          {content.live.live && (
            <Link className="watch-link is-live" href="/watch">
              <span className="logo live"><span className="live-dot" aria-hidden /></span>
              <span><strong>Live now</strong><span>{content.live.title || "Join the service"}</span></span>
              <ArrowIcon />
            </Link>
          )}
          <Link className="watch-link" href="/sermons">
            <span className="logo all"><PlayIcon style={{ color: "#fff" }} /></span>
            <span><strong>All sermons</strong><span>Watch and listen again</span></span>
            <ArrowIcon />
          </Link>
          {social.youtube && (
            <a className="watch-link" href={social.youtube} target="_blank" rel="noopener">
              <span className="logo yt"><YoutubeIcon style={{ color: "#fff" }} /></span>
              <span><strong>YouTube</strong><span>Heal The World Ministries</span></span>
              <ArrowIcon />
            </a>
          )}
          {social.facebook && (
            <a className="watch-link" href={social.facebook} target="_blank" rel="noopener">
              <span className="logo fb"><FacebookIcon style={{ color: "#fff" }} /></span>
              <span><strong>Facebook</strong><span>{social.facebook.replace(/^https?:\/\/(www\.|m\.)?/, "")}</span></span>
              <ArrowIcon />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- events */

async function UpcomingEvents() {
  const [events, settings] = await Promise.all([getUpcomingEvents(6), getSettings()]);
  const tz = settings.time_zone;
  // Featured event first, otherwise the soonest one
  const featured = events.find((e) => e.is_featured) ?? events[0];
  const rest = events.filter((e) => e !== featured).slice(0, 3);

  return (
    <section className="events section reveal" id="events" aria-labelledby="events-title">
      <div className="wrap">
        <SectionHead eyebrow="What's on" title="Upcoming events" id="events-title"
          link={events.length > 0 ? { href: "/events", label: "See all events" } : undefined} />
        {featured ? (
          <div className="events-grid">
            <FeaturedEvent event={featured} tz={tz} />
            {rest.length > 0 && (
              <ul className="event-list">
                {rest.map((e) => (
                  <EventRow key={e.id} event={e} tz={tz} />
                ))}
              </ul>
            )}
          </div>
        ) : (
          <NoEvents facebook={settings.social.facebook} />
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- ministries */

async function Ministries() {
  const ministries = await getMinistries();
  if (!ministries.length) return null;
  return (
    <section className="section section-mist reveal" aria-labelledby="ministries-title">
      <div className="wrap">
        <SectionHead eyebrow="Get connected" title="Our ministries" id="ministries-title"
          text="There is a place for everyone to grow, serve and belong."
          link={{ href: "/ministries", label: "All ministries" }} />
        <ul className="card-grid">
          {ministries.slice(0, 6).map((m) => (
            <li key={m.slug}>
              <Link className="media-card" href={`/ministries/${m.slug}`}>
                <span className="media-card-img">
                  {m.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image_url} alt="" loading="lazy" />
                  ) : <span className="media-card-mark"><Image src={logo} alt="" width={64} /></span>}
                </span>
                <span className="media-card-body">
                  <strong>{m.name}</strong>
                  <span>{m.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- testimonies */

async function Testimonies() {
  const featured = await getTestimonies(true);
  const list = featured.results.length ? featured.results : (await getTestimonies()).results;
  if (!list.length) return null;
  return (
    <section className="section reveal" aria-labelledby="testimonies-title">
      <div className="wrap">
        <SectionHead eyebrow="Testimonies" title="What God is doing" id="testimonies-title"
          link={{ href: "/testimonies", label: "Read more testimonies" }} />
        <ul className="testimony-grid">
          {list.slice(0, 3).map((t) => (
            <li key={t.id} className="testimony-card">
              <QuoteIcon className="testimony-quote" />
              {t.title && <h3>{t.title}</h3>}
              <p>{t.body.length > 280 ? `${t.body.slice(0, 280).trimEnd()}…` : t.body}</p>
              <span className="testimony-name">{t.name}</span>
            </li>
          ))}
        </ul>
        <div className="center-actions">
          <Link className="btn btn-ghost" href="/testimonies#share">Share your testimony</Link>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- prayer + giving */

async function PrayerBand() {
  const settings = await getSettings();
  return (
    <section className="prayer-band reveal" aria-labelledby="prayer-title">
      <div className="wrap">
        <div className="prayer-band-copy">
          <p className="eyebrow">We are praying with you</p>
          <h2 id="prayer-title">Need prayer?</h2>
          <p>
            Whatever you are facing, sickness, family trouble, finances or a battle no one else knows about, you do not
            have to carry it alone. Our prayer team will stand with you.
          </p>
        </div>
        <div className="btn-row">
          <Link className="btn btn-primary" href="/prayer"><PrayerIcon /> Send a prayer request</Link>
          {settings.whatsapp && (
            <a className="btn btn-ghost" href={whatsappChat(settings.whatsapp, "Hello, please pray with me.")} target="_blank" rel="noopener">
              <WhatsAppIcon /> WhatsApp us
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function GiveBand() {
  return (
    <section className="give-band" aria-labelledby="give-title">
      <div className="wrap">
        <div>
          <p className="eyebrow" id="give-title">Tithes &amp; offerings</p>
          <blockquote className="scripture">
            “Bring ye all the tithes into the storehouse, that there may be meat in mine house, and prove me now
            herewith, saith the LORD of hosts, if I will not open you the windows of heaven, and pour you out a
            blessing.”<cite>Malachi 3:10</cite>
          </blockquote>
        </div>
        <div className="btn-row">
          <Link className="btn btn-gold" href="/give">Give an offering</Link>
          <Link className="btn btn-primary" href="/give?type=tithe">Pay your tithe</Link>
        </div>
      </div>
    </section>
  );
}
