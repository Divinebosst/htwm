"use client";

import { useState, useSyncExternalStore } from "react";
import { FacebookIcon, LinkIcon, ShareIcon, WhatsAppIcon } from "./icons";

const noop = () => () => {};

/** WhatsApp, Facebook and copy-link buttons (plus the phone's own share sheet where available). */
export default function Share({ url, text, label = "Share" }: { url: string; text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  // Only after the page has loaded in a browser that offers a share sheet (avoids a server/browser mismatch)
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <div className="share" role="group" aria-label={label}>
      <span className="share-label">{label}</span>
      <a className="share-btn wa" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank"
        rel="noopener" aria-label="Share on WhatsApp"><WhatsAppIcon /></a>
      <a className="share-btn fb" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank" rel="noopener" aria-label="Share on Facebook"><FacebookIcon /></a>
      <button type="button" className="share-btn" onClick={copy} aria-label="Copy link">
        <LinkIcon />
      </button>
      {canShare && (
        <button type="button" className="share-btn" aria-label="More ways to share"
          onClick={() => navigator.share({ title: text, url }).catch(() => {})}>
          <ShareIcon />
        </button>
      )}
      <span className="share-copied" role="status">{copied ? "Link copied" : ""}</span>
    </div>
  );
}
