"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import logo from "@/assets/logo.png";
import LiveBadge from "./LiveBadge";
import { ChevronIcon, CloseIcon, MenuIcon } from "./icons";
import CartLink from "./store/CartLink";

/*
  Main navigation. Church information comes first; the store sits under
  Resources, with the cart button always to hand. "Plan your visit" and
  "Give" are the two main actions.
*/

type NavLink = { href: string; label: string; text?: string };
type NavItem = NavLink | { label: string; items: NavLink[] };

export const NAV: NavItem[] = [
  {
    label: "About",
    items: [
      { href: "/about", label: "About us", text: "Our story, mission and what we believe" },
      { href: "/about#leaders", label: "Our leaders", text: "Apostle Chrispen & Prophetess Yvonne Mahovo" },
      { href: "/ministries", label: "Ministries", text: "Find your place to grow and serve" },
      { href: "/branches", label: "Branches", text: "Find a church near you" },
    ],
  },
  {
    label: "Sermons",
    items: [
      { href: "/sermons", label: "Sermons", text: "Watch and listen again" },
      { href: "/watch", label: "Watch live", text: "Join our services online" },
      { href: "/gallery", label: "Photos & videos", text: "Moments from church life" },
    ],
  },
  { href: "/events", label: "Events" },
  {
    label: "Connect",
    items: [
      { href: "/visit", label: "Plan your visit", text: "Service times, directions and what to expect" },
      { href: "/prayer", label: "Prayer request", text: "Let us pray with you" },
      { href: "/testimonies", label: "Testimonies", text: "What God is doing among us" },
      { href: "/contact", label: "Contact us", text: "Call, WhatsApp, email or visit" },
    ],
  },
  {
    label: "Resources",
    items: [
      { href: "/devotionals", label: "Devotionals & news", text: "Daily word, prayer points and updates" },
      { href: "/store", label: "Church store", text: "Books, sermons and church gifts" },
    ],
  },
];

export function Brand() {
  return (
    <>
      <span className="brand-badge">
        <Image src={logo} alt="" width={52} priority />
      </span>
      <span className="brand-text">
        <span className="brand-name">Heal The World</span>
        <span className="brand-sub">Ministries International</span>
      </span>
    </>
  );
}

function isCurrent(pathname: string, href: string) {
  const path = href.split("#")[0];
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();
  // Menus close by themselves on a new page: they remember the page they were opened on
  const [mobile, setMobile] = useState<string | null>(null);
  const [group, setGroup] = useState<{ path: string; label: string } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const mobileOpen = mobile === pathname;
  const openGroup = group?.path === pathname ? group.label : null;
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!openGroup && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGroup(null);
        setMobile(null);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (openGroup && navRef.current && !navRef.current.contains(e.target as Node)) setGroup(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    if (mobileOpen) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      document.body.style.overflow = "";
    };
  }, [openGroup, mobileOpen]);

  const toggleGroup = (label: string) => setGroup(openGroup === label ? null : { path: pathname, label });

  return (
    <header className="site-header" data-scrolled={scrolled || undefined}>
      <div className="wrap header-row">
        <Link className="brand" href="/" aria-label="Heal The World Ministries International, home">
          <Brand />
        </Link>

        <nav className="nav" aria-label="Main" ref={navRef}>
          <ul className="nav-list">
            {NAV.map((item) =>
              "items" in item ? (
                <NavGroup key={item.label} label={item.label} items={item.items} pathname={pathname}
                  open={openGroup === item.label}
                  onToggle={() => toggleGroup(item.label)}
                  onHover={(on) => setGroup(on ? { path: pathname, label: item.label } : null)} />
              ) : (
                <li key={item.href}>
                  <Link className="nav-top" href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="header-actions">
          <LiveBadge />
          <CartLink />
          <Link className="btn btn-gold btn-sm header-give" href="/give" aria-current={isCurrent(pathname, "/give") ? "page" : undefined}>
            Give
          </Link>
          <Link className="btn btn-primary btn-sm header-visit" href="/visit" aria-current={isCurrent(pathname, "/visit") ? "page" : undefined}>
            Plan your visit
          </Link>
          <button className="nav-toggle" type="button" aria-expanded={mobileOpen} aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"} onClick={() => setMobile(mobileOpen ? null : pathname)}>
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <MobileMenu open={mobileOpen} pathname={pathname} onClose={() => setMobile(null)} />
    </header>
  );
}

function NavGroup({ label, items, pathname, open, onToggle, onHover }: {
  label: string;
  items: NavLink[];
  pathname: string;
  open: boolean;
  onToggle: () => void;
  onHover: (on: boolean) => void;
}) {
  const id = useId();
  const current = items.some((i) => isCurrent(pathname, i.href));
  // Hover opens it for mouse users; tapping or Enter opens it for everyone else
  const hoverable = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  return (
    <li className="nav-group" data-open={open || undefined}
      onMouseEnter={() => hoverable() && onHover(true)} onMouseLeave={() => hoverable() && onHover(false)}>
      <button type="button" className="nav-top" aria-expanded={open} aria-controls={id}
        data-current={current || undefined} onClick={onToggle}>
        {label}
        <ChevronIcon className="nav-chevron" />
      </button>
      <div className="nav-panel" id={id}>
        <ul>
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} aria-current={isCurrent(pathname, i.href) && !i.href.includes("#") ? "page" : undefined}>
                <strong>{i.label}</strong>
                {i.text && <span>{i.text}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

function MobileMenu({ open, pathname, onClose }: { open: boolean; pathname: string; onClose: () => void }) {
  const [section, setSection] = useState<string | null>(null);
  return (
    <div className="mobile-menu" id="mobile-menu" data-open={open || undefined} inert={!open}>
      <div className="mm-backdrop" onClick={onClose} aria-hidden />
      <nav className="mm-panel" aria-label="Main">
        <div className="mm-head">
          <span className="mm-title">Menu</span>
          <button type="button" className="mm-close" onClick={onClose} aria-label="Close menu"><CloseIcon /></button>
        </div>
        <ul className="mm-list">
          {NAV.map((item) =>
            "items" in item ? (
              <li key={item.label} className="mm-group" data-open={section === item.label || undefined}>
                <button type="button" className="mm-top" aria-expanded={section === item.label}
                  onClick={() => setSection(section === item.label ? null : item.label)}>
                  {item.label}
                  <ChevronIcon />
                </button>
                <ul className="mm-sub">
                  {item.items.map((i) => (
                    <li key={i.href}>
                      <Link href={i.href} onClick={onClose}
                        aria-current={isCurrent(pathname, i.href) && !i.href.includes("#") ? "page" : undefined}>
                        {i.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={item.href}>
                <Link className="mm-top" href={item.href} onClick={onClose}
                  aria-current={isCurrent(pathname, item.href) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ),
          )}
        </ul>
        <div className="mm-actions">
          <Link className="btn btn-primary" href="/visit" onClick={onClose}>Plan your visit</Link>
          <Link className="btn btn-gold" href="/give" onClick={onClose}>Give</Link>
        </div>
      </nav>
    </div>
  );
}
