import Link from "next/link";
import type { Sermon } from "@/lib/api";
import { HeadphonesIcon, PlayIcon } from "./icons";
import { niceDate } from "./ui";

export default function SermonCard({ sermon: s }: { sermon: Sermon }) {
  return (
    <Link className="media-card sermon-card" href={`/sermons/${s.slug}`}>
      <span className="media-card-img video">
        {s.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.thumbnail_url} alt="" loading="lazy" decoding="async" />
        ) : null}
        <span className="sermon-play" aria-hidden>{s.video_id ? <PlayIcon /> : <HeadphonesIcon />}</span>
        {s.series && <span className="media-card-tag">{s.series}</span>}
      </span>
      <span className="media-card-body">
        <span className="eyebrow">{niceDate(s.preached_on)}</span>
        <strong>{s.title}</strong>
        <span className="media-card-meta">{[s.speaker, s.scripture].filter(Boolean).join(" · ")}</span>
      </span>
    </Link>
  );
}
