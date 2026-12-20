"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Album, AlbumItem } from "@/lib/api";
import { ArrowIcon, CloseIcon, ImageIcon, PlayIcon } from "./icons";

/** Albums with category buttons. */
export function AlbumGrid({ albums }: { albums: Album[] }) {
  const [category, setCategory] = useState("");
  const categories = [...new Set(albums.map((a) => a.category).filter(Boolean))];
  const shown = category ? albums.filter((a) => a.category === category) : albums;
  return (
    <>
      {categories.length > 1 && (
        <div className="st-filters" role="group" aria-label="Show">
          <button type="button" className="st-chip" aria-pressed={!category} onClick={() => setCategory("")}>Everything</button>
          {categories.map((c) => (
            <button key={c} type="button" className="st-chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
      )}
      <ul className="card-grid">
        {shown.map((a) => (
          <li key={a.slug}>
            <Link className="media-card" href={`/gallery/${a.slug}`}>
              <span className="media-card-img">
                {a.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.cover_url} alt="" loading="lazy" decoding="async" />
                ) : <ImageIcon className="placeholder-icon" />}
                {a.category && <span className="media-card-tag">{a.category}</span>}
              </span>
              <span className="media-card-body">
                <strong>{a.title}</strong>
                <span className="media-card-meta">{a.count} {a.count === 1 ? "item" : "items"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Photo and video grid with a full-screen viewer (arrow keys, Escape, swipe-free buttons). */
export function AlbumViewer({ items, title }: { items: AlbumItem[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const show = (i: number) => {
    lastFocus.current = document.activeElement as HTMLElement;
    setOpen(i);
  };
  const close = useCallback(() => {
    setOpen(null);
    lastFocus.current?.focus();
  }, []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  const current = open === null ? null : items[open];
  return (
    <>
      <ul className="photo-grid">
        {items.map((item, i) => (
          <li key={item.id}>
            <button type="button" className="photo-tile" onClick={() => show(i)}
              aria-label={`${item.video_id ? "Play video" : "View photo"} ${i + 1} of ${items.length}${item.caption ? `: ${item.caption}` : ""}`}>
              {item.thumbnail_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumbnail_url} alt="" loading="lazy" decoding="async" />
              )}
              {item.video_id && <span className="sermon-play" aria-hidden><PlayIcon /></span>}
            </button>
          </li>
        ))}
      </ul>
      {current && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${title}: ${open! + 1} of ${items.length}`}>
          <div className="lightbox-backdrop" onClick={close} aria-hidden />
          <figure className="lightbox-figure">
            {current.video_id ? (
              <div className="yt-lite">
                <iframe src={`https://www.youtube-nocookie.com/embed/${current.video_id}?autoplay=1&rel=0`} title={current.caption || title}
                  allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current.image_url ?? ""} alt={current.caption || `${title}, photo ${open! + 1}`} />
            )}
            <figcaption>{current.caption}<span>{open! + 1} / {items.length}</span></figcaption>
          </figure>
          <button ref={closeRef} type="button" className="lb-btn lb-close" onClick={close} aria-label="Close"><CloseIcon /></button>
          {items.length > 1 && (
            <>
              <button type="button" className="lb-btn lb-prev" onClick={() => step(-1)} aria-label="Previous"><ArrowIcon /></button>
              <button type="button" className="lb-btn lb-next" onClick={() => step(1)} aria-label="Next"><ArrowIcon /></button>
            </>
          )}
        </div>
      )}
    </>
  );
}
