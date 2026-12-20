"use client";

import { useState } from "react";
import { PlayIcon } from "./icons";

/**
 * A YouTube video that costs nothing until someone presses play: only the
 * thumbnail loads, then YouTube's player replaces it. Keeps pages fast on
 * mobile data and never loads more than one player at a time.
 */
export default function YouTubeLite({ id, title, thumbnail }: { id: string; title: string; thumbnail?: string | null }) {
  const [playing, setPlaying] = useState(false);
  const poster = thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return (
    <div className="yt-lite">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button type="button" className="yt-lite-play" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
          {/* The thumbnail comes from YouTube, so its size is fixed by the 16:9 frame */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" loading="lazy" decoding="async" />
          <span className="yt-lite-icon"><PlayIcon /></span>
        </button>
      )}
    </div>
  );
}
