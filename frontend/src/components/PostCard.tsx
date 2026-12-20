import Link from "next/link";
import type { Post } from "@/lib/api";
import { BookIcon } from "./icons";
import { niceDate } from "./ui";

export default function PostCard({ post: p }: { post: Post }) {
  return (
    <Link className="media-card post-card" href={`/devotionals/${p.slug}`}>
      <span className="media-card-img">
        {p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image_url} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="post-verse"><BookIcon />{p.scripture_ref || p.kind_label}</span>
        )}
        <span className="media-card-tag">{p.kind_label}</span>
      </span>
      <span className="media-card-body">
        <span className="eyebrow">{niceDate(p.publish_at)}{p.topic ? ` · ${p.topic}` : ""}</span>
        <strong>{p.title}</strong>
        {p.summary && <span>{p.summary}</span>}
      </span>
    </Link>
  );
}
