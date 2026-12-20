"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import logo from "@/assets/logo.png";
import {
  BagIcon,
  BookIcon,
  CalendarIcon,
  ChatIcon,
  ChurchIcon,
  GlobeIcon,
  HeartIcon,
  ImageIcon,
  PlayIcon,
  QuoteIcon,
  YoutubeIcon,
  ClockIcon,
  DashboardIcon,
  ExternalIcon,
  GiftIcon,
  LogIcon,
  MenuIcon,
  CloseIcon,
  PrayerIcon,
  SettingsIcon,
  SignOutIcon,
  TagIcon,
  TruckIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";
import { useAuth } from "./auth";
import { Loading, ToastProvider } from "./ui";

type NavItem = { href: string; label: string; perm: string; Icon: (p: { className?: string }) => React.ReactNode; group?: string };

export const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", perm: "dashboard.view", Icon: DashboardIcon },
  { group: "Church life", href: "/admin/events", label: "Events", perm: "events.edit", Icon: CalendarIcon },
  { href: "/admin/services", label: "Service times", perm: "services.edit", Icon: ClockIcon },
  { href: "/admin/live", label: "Live stream", perm: "live.edit", Icon: YoutubeIcon },
  { href: "/admin/sermons", label: "Sermons", perm: "sermons.edit", Icon: PlayIcon },
  { href: "/admin/devotionals", label: "Devotionals & news", perm: "posts.edit", Icon: BookIcon },
  { href: "/admin/gallery", label: "Photos & videos", perm: "gallery.edit", Icon: ImageIcon },
  { group: "From visitors", href: "/admin/prayer", label: "Prayer requests", perm: "prayer.view", Icon: PrayerIcon },
  { href: "/admin/testimonies", label: "Testimonies", perm: "testimonies.review", Icon: QuoteIcon },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.view", Icon: ChatIcon },
  { group: "Website", href: "/admin/website", label: "Website text", perm: "content.edit", Icon: GlobeIcon },
  { href: "/admin/leaders", label: "Leaders", perm: "content.edit", Icon: UserIcon },
  { href: "/admin/ministries", label: "Ministries", perm: "content.edit", Icon: HeartIcon },
  { href: "/admin/branches", label: "Branches", perm: "content.edit", Icon: ChurchIcon },
  { group: "Giving & store", href: "/admin/gifts", label: "Gifts", perm: "gifts.view", Icon: GiftIcon },
  { href: "/admin/giving", label: "Giving categories", perm: "giving.edit", Icon: TagIcon },
  { href: "/admin/orders", label: "Store orders", perm: "orders.view", Icon: TruckIcon },
  { href: "/admin/store", label: "Store items", perm: "store.edit", Icon: BagIcon },
  { group: "Administration", href: "/admin/settings", label: "Church settings", perm: "settings.view", Icon: SettingsIcon },
  { href: "/admin/users", label: "Staff accounts", perm: "users.view", Icon: UsersIcon },
  { href: "/admin/audit", label: "Audit log", perm: "audit.view", Icon: LogIcon },
];

/** Which menu heading each page sits under */
const GROUP_OF = new Map<string, string | undefined>();
NAV.reduce<string | undefined>((group, n) => {
  const g = n.group ?? group;
  GROUP_OF.set(n.href, g);
  return g;
}, undefined);

const ROLE_TONE: Record<string, string> = {
  system_admin: "adm-role-system",
  admin: "adm-role-admin",
  pastor: "adm-role-pastor",
  caretaker: "adm-role-caretaker",
};

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { state, me, can, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const mustChange = !!me?.must_change_password;
  useEffect(() => {
    if (state.status === "signed-out") router.replace("/admin/login");
    else if (mustChange && pathname !== "/admin/account") router.replace("/admin/account");
  }, [state.status, mustChange, pathname, router]);

  if (state.status !== "signed-in" || !me) {
    return (
      <div className="adm-splash">
        <Loading label={state.status === "signed-out" ? "Taking you to sign in…" : "Loading the church admin…"} />
      </div>
    );
  }

  const items = mustChange ? [] : NAV.filter((n) => can(n.perm));
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <ToastProvider>
      <div className={`adm-app${menuOpen ? " menu-open" : ""}`}>
        <aside className="adm-side" aria-label="Admin menu">
          <div className="adm-side-head">
            <Link href="/admin" className="adm-brand" onClick={() => setMenuOpen(false)}>
              <span className="adm-brand-badge"><Image src={logo} alt="" width={40} /></span>
              <span>
                <strong>Heal The World</strong>
                <small>Church admin</small>
              </span>
            </Link>
            <button type="button" className="adm-menu-btn" aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
          <nav className="adm-nav" onClick={() => setMenuOpen(false)}>
            {items.map(({ href, label, Icon }, i) => {
              // A small heading above the first item of each group the person can see
              const group = GROUP_OF.get(href);
              return (
                <Fragment key={href}>
                  {group && group !== GROUP_OF.get(items[i - 1]?.href) && <span className="adm-nav-group">{group}</span>}
                  <Link href={href} aria-current={isActive(href) ? "page" : undefined}>
                    <Icon /> {label}
                  </Link>
                </Fragment>
              );
            })}
            <Link href="/admin/account" aria-current={pathname === "/admin/account" ? "page" : undefined}>
              <UserIcon /> My account
            </Link>
            <a href="/" target="_blank" rel="noopener" className="adm-nav-muted">
              <ExternalIcon /> View website
            </a>
          </nav>
          <div className="adm-side-user">
            <div>
              <strong>{me.full_name}</strong>
              <span className={`adm-role ${ROLE_TONE[me.role] ?? ""}`}>{me.role_label}</span>
            </div>
            <button type="button" className="adm-signout" onClick={() => signOut()}>
              <SignOutIcon /> Sign out
            </button>
          </div>
        </aside>
        <main className="adm-main">{children}</main>
      </div>
    </ToastProvider>
  );
}
