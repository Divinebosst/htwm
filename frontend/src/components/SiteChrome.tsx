/* Top bar and footer. They read contact details and links from the backend. */
import Link from "next/link";
import { getServiceTimes, getSettings } from "@/lib/api";
import { directionsUrl, serviceTime, telHref, whatsappChat } from "@/lib/format";
import { Brand } from "./SiteHeader";
import { DirectionsIcon, FacebookIcon, MailIcon, PhoneIcon, WhatsAppIcon, YoutubeIcon } from "./icons";

export async function TopBar() {
  const s = await getSettings();
  const phone = s.phones[0];
  return (
    <div className="topbar">
      <div className="wrap">
        <p className="topbar-tag">
          Healings<span>·</span>Miracles<span>·</span>Deliverances
        </p>
        <div className="topbar-links">
          {phone && (
            <a href={telHref(phone)} aria-label={`Call ${phone}`}>
              <PhoneIcon />
              <span>{phone}</span>
            </a>
          )}
          {s.whatsapp && (
            <a href={whatsappChat(s.whatsapp)} target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
              <WhatsAppIcon />
              <span className="hide-sm">WhatsApp</span>
            </a>
          )}
          {s.social.facebook && (
            <a href={s.social.facebook} target="_blank" rel="noopener" aria-label="Facebook">
              <FacebookIcon />
            </a>
          )}
          {s.social.youtube && (
            <a href={s.social.youtube} target="_blank" rel="noopener" aria-label="YouTube">
              <YoutubeIcon />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

const EXPLORE = [
  ["/about", "About us"],
  ["/about#leaders", "Our leaders"],
  ["/sermons", "Sermons"],
  ["/events", "Events"],
  ["/ministries", "Ministries"],
  ["/branches", "Branches"],
  ["/gallery", "Photos & videos"],
];
const INVOLVED = [
  ["/visit", "Plan your visit"],
  ["/prayer", "Prayer request"],
  ["/testimonies", "Testimonies"],
  ["/give", "Give"],
  ["/devotionals", "Devotionals & news"],
  ["/store", "Church store"],
];

export async function SiteFooter() {
  const [s, services] = await Promise.all([getSettings(), getServiceTimes()]);
  const directions = directionsUrl(s.address, s.maps_url);
  return (
    <footer className="site-footer" id="contact-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link className="brand" href="/">
              <Brand />
            </Link>
            <p className="footer-tagline">
              Changing lives
              <br />
              Reviving nations
            </p>
            <p className="footer-church">Omega Family Church</p>
            <div className="footer-social">
              {s.social.facebook && (
                <a href={s.social.facebook} target="_blank" rel="noopener" aria-label="Facebook"><FacebookIcon /></a>
              )}
              {s.social.youtube && (
                <a href={s.social.youtube} target="_blank" rel="noopener" aria-label="YouTube"><YoutubeIcon /></a>
              )}
              {s.whatsapp && (
                <a href={whatsappChat(s.whatsapp)} target="_blank" rel="noopener" aria-label="WhatsApp"><WhatsAppIcon /></a>
              )}
            </div>
          </div>

          <div>
            <h2 className="footer-h">Visit us</h2>
            {s.address && <p className="footer-address">{s.address}</p>}
            {services.length > 0 && (
              <ul className="footer-times">
                {services.slice(0, 3).map((t) => {
                  const st = serviceTime(t.start_time);
                  return <li key={t.id}><span>{t.day_name}</span> {st.time} {st.meridiem}</li>;
                })}
              </ul>
            )}
            <ul>
              <li><Link href="/visit">Plan your visit</Link></li>
              {directions && (
                <li><a href={directions} target="_blank" rel="noopener"><DirectionsIcon /> Get directions</a></li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="footer-h">Explore</h2>
            <ul>{EXPLORE.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </div>

          <div>
            <h2 className="footer-h">Get involved</h2>
            <ul>{INVOLVED.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </div>

          <div>
            <h2 className="footer-h">Contact</h2>
            <ul className="footer-contact">
              {s.phones.map((p) => (
                <li key={p}><a href={telHref(p)}><PhoneIcon /> {p}</a></li>
              ))}
              {s.whatsapp && (
                <li><a href={whatsappChat(s.whatsapp)} target="_blank" rel="noopener"><WhatsAppIcon /> WhatsApp us</a></li>
              )}
              {s.email && <li><a href={`mailto:${s.email}`}><MailIcon /> {s.email}</a></li>}
              <li><Link href="/contact">Contact page</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {CURRENT_YEAR} {s.church_name} · Omega Family Church</p>
          <p className="footer-legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

// Read once when the server starts (avoids a "current time" read during rendering)
const CURRENT_YEAR = new Date().getFullYear();
