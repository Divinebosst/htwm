/* Small shared pieces used across the public pages. */
import Link from "next/link";
import Rays from "./Rays";
import { ArrowIcon } from "./icons";

/** The page heading used on every inner page: eyebrow, big title (last words in purple), lead, rays. */
export function PageHero({ eyebrow, title, accent, lead, children, back }: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <section className="page-hero" aria-labelledby="page-title">
      <Rays variant="page" />
      <div className="wrap">
        {back && (
          <Link className="back-link" href={back.href}>
            <ArrowIcon /> {back.label}
          </Link>
        )}
        <p className="eyebrow">{eyebrow}</p>
        <h1 id="page-title">
          {title}
          {accent && <> <span>{accent}</span></>}
        </h1>
        {lead && <div className="lead">{lead}</div>}
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, text, id, link, center }: {
  eyebrow?: string;
  title: string;
  text?: React.ReactNode;
  id?: string;
  link?: { href: string; label: string };
  center?: boolean;
}) {
  const head = (
    <div className={`section-head${center ? " center" : ""}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
  if (!link) return head;
  return (
    <div className="head-row">
      {head}
      <Link className="link-arrow" href={link.href}>
        {link.label} <ArrowIcon />
      </Link>
    </div>
  );
}

export function Paragraphs({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={className ?? "prose"}>
      {items.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** Text written in the admin: blank lines are paragraphs, lines starting "- " are a list. */
export function RichText({ blocks }: { blocks: string[] }) {
  return (
    <div className="prose">
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length && lines.every((l) => /^[-•*]\s+/.test(l))) {
          return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.replace(/^[-•*]\s+/, "")}</li>)}</ul>;
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

export function EmptyState({ title, children, action }: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** "1 March 2026" for dates (YYYY-MM-DD) or timestamps */
export function niceDate(value: string, timeZone = "Africa/Harare") {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone }).format(d);
}
