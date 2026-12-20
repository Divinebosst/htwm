import type { MetadataRoute } from "next";
import {
  getAlbums,
  getBranches,
  getLeaders,
  getMinistries,
  getPastEvents,
  getPosts,
  getProducts,
  getSermons,
  getUpcomingEvents,
} from "@/lib/api";
import { siteUrl } from "@/lib/site";

type Entry = MetadataRoute.Sitemap[number];

const STATIC: [path: string, priority: number, freq: Entry["changeFrequency"]][] = [
  ["/", 1, "weekly"],
  ["/visit", 0.9, "monthly"],
  ["/about", 0.8, "monthly"],
  ["/events", 0.8, "weekly"],
  ["/sermons", 0.8, "weekly"],
  ["/watch", 0.7, "weekly"],
  ["/devotionals", 0.7, "weekly"],
  ["/ministries", 0.7, "monthly"],
  ["/branches", 0.7, "monthly"],
  ["/give", 0.7, "monthly"],
  ["/prayer", 0.6, "yearly"],
  ["/testimonies", 0.6, "weekly"],
  ["/gallery", 0.6, "weekly"],
  ["/store", 0.5, "weekly"],
  ["/contact", 0.6, "yearly"],
  ["/privacy", 0.2, "yearly"],
  ["/terms", 0.2, "yearly"],
];

/** Every public page, for search engines. Unpublished and scheduled items never appear (the API hides them). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const at = (path: string, extra: Partial<Entry> = {}): Entry => ({ url: `${base}${path}`, ...extra });

  const [upcoming, past, sermons, posts, ministries, branches, leaders, albums, products] = await Promise.all([
    getUpcomingEvents(), getPastEvents(50), getSermons("page_size=200"), getPosts("page_size=200"),
    getMinistries(), getBranches(), getLeaders(), getAlbums(), getProducts(),
  ]);

  return [
    ...STATIC.map(([path, priority, changeFrequency]) => at(path, { priority, changeFrequency })),
    ...upcoming.map((e) => at(`/events/${e.slug}`, { priority: 0.7, changeFrequency: "weekly" })),
    ...past.map((e) => at(`/events/${e.slug}`, { priority: 0.3, changeFrequency: "yearly" })),
    ...sermons.results.map((s) => at(`/sermons/${s.slug}`, { lastModified: s.preached_on, priority: 0.6 })),
    ...posts.results.map((p) => at(`/devotionals/${p.slug}`, { lastModified: p.publish_at, priority: 0.5 })),
    ...ministries.map((m) => at(`/ministries/${m.slug}`, { priority: 0.5 })),
    ...branches.map((b) => at(`/branches/${b.slug}`, { priority: 0.6 })),
    ...leaders.map((l) => at(`/leaders/${l.slug}`, { priority: 0.5 })),
    ...albums.map((a) => at(`/gallery/${a.slug}`, { lastModified: a.happened_on ?? undefined, priority: 0.4 })),
    ...products.map((p) => at(`/store/${p.slug}`, { priority: 0.4 })),
  ];
}
