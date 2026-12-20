/*
  Talks to the Django backend.

  Server components call these functions. Each result is cached for about a
  minute ("minutes" profile), so edits made in the Django admin show up on the
  site shortly after saving without hitting the API on every page view.
  If the API can't be reached, the site falls back to safe defaults instead of
  crashing.
*/
import { cacheLife, cacheTag } from "next/cache";

export const API_URL = (process.env.DJANGO_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export type Settings = {
  church_name: string;
  short_name: string;
  time_zone: string;
  phones: string[];
  whatsapp: string;
  email: string;
  address: string;
  maps_url: string;
  social: { facebook: string; youtube: string; website: string };
  giving: GivingSettings;
  store: StoreSettings;
};

export type StoreSettings = {
  delivery_enabled: boolean;
  delivery_fee: string;
  delivery_note: string;
  collect_note: string;
};

export type GivingSettings = {
  currency: string;
  preset_amounts: number[];
  ecocash: { merchant_name: string; merchant_code: string; steps: string[] };
  bank: {
    account_name: string;
    bank_name: string;
    branch: string;
    account_number: string;
    account_currency: string;
    swift: string;
  };
  online_giving_url: string;
  abroad: { recipient_name: string; recipient_phone: string; country: string; services: string[] };
  /** Empty until PayPal is connected on the server. */
  paypal_client_id: string;
  paypal_mode: "sandbox" | "live";
  /** True once Paynow (EcoCash, InnBucks, O'mari, OneMoney) is connected on the server. */
  mobile_money_enabled: boolean;
};

export type ServiceTime = {
  id: number;
  day: number;
  day_name: string;
  start_time: string; // "HH:MM:SS"
  title: string;
  description: string;
};

export type ChurchEvent = {
  id: number;
  slug: string;
  title: string;
  category: string;
  category_label: string;
  starts_at: string;
  ends_at: string | null;
  location: string;
  summary: string;
  description: string;
  image_url: string | null;
  registration_url: string;
  maps_url: string;
  show_countdown: boolean;
  status: "upcoming" | "ongoing" | "past";
  branch: { slug: string; name: string } | null;
  is_featured: boolean;
};

export type GivingCategory = {
  key: string;
  label: string;
  description: string;
  reference_code: string;
  asks_purpose: boolean;
};

export const FALLBACK_SETTINGS: Settings = {
  church_name: "Heal The World Ministries International",
  short_name: "Heal The World Ministries",
  time_zone: "Africa/Harare",
  phones: ["0775 856 800"],
  whatsapp: "263775856800",
  email: "",
  address: "",
  maps_url: "",
  social: {
    facebook: "https://www.facebook.com/apostlemahovoperth",
    youtube: "https://www.youtube.com/results?search_query=Apostle+Chrispen+Mahovo",
    website: "https://www.healtheworldministries.com",
  },
  giving: {
    currency: "USD",
    preset_amounts: [10, 20, 50, 100, 200, 500],
    ecocash: { merchant_name: "", merchant_code: "", steps: [] },
    bank: { account_name: "", bank_name: "", branch: "", account_number: "", account_currency: "", swift: "" },
    online_giving_url: "",
    abroad: { recipient_name: "", recipient_phone: "", country: "", services: [] },
    paypal_client_id: "",
    paypal_mode: "sandbox",
    mobile_money_enabled: false,
  },
  store: { delivery_enabled: false, delivery_fee: "0.00", delivery_note: "", collect_note: "" },
};

async function getJSON<T>(path: string, fallback: T): Promise<T> {
  try {
    // Caching happens once, in the "use cache" functions below (tagged, so admin edits show at once).
    // The fetch itself must not be cached too: that copy has no tags and would outlive an edit.
    const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!res.ok) {
      if (res.status !== 404) console.error(`[api] ${path} returned ${res.status}`);
      return fallback;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`[api] could not reach ${API_URL}${path}:`, (err as Error).message);
    return fallback;
  }
}

/*
  The website may be built or served while the backend is still a version behind
  (deploys of the two parts don't happen at the same moment). Fields added to the
  API later are filled with safe defaults here, so a missing one never breaks a page.
*/
const ASSUMED_EVENT_HOURS = 3; // as the backend: an event with no end time lasts 3 hours

function eventStatus(e: Pick<ChurchEvent, "starts_at" | "ends_at">): ChurchEvent["status"] {
  const now = Date.now();
  const start = Date.parse(e.starts_at);
  const end = e.ends_at ? Date.parse(e.ends_at) : start + ASSUMED_EVENT_HOURS * 3600_000;
  if (Number.isNaN(start) || now < start) return "upcoming";
  return now <= end ? "ongoing" : "past";
}

function withEventDefaults(e: ChurchEvent): ChurchEvent {
  return { ...e, maps_url: e.maps_url ?? "", show_countdown: e.show_countdown ?? false,
    branch: e.branch ?? null, status: e.status ?? eventStatus(e) };
}

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");
  return { ...FALLBACK_SETTINGS, ...(await getJSON("/api/settings", FALLBACK_SETTINGS)) };
}

export async function getServiceTimes(): Promise<ServiceTime[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("services");
  return getJSON("/api/services", []);
}

export async function getUpcomingEvents(limit = 0): Promise<ChurchEvent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events");
  return (await getJSON<ChurchEvent[]>(`/api/events${limit ? `?limit=${limit}` : ""}`, [])).map(withEventDefaults);
}

export async function getPastEvents(limit = 6): Promise<ChurchEvent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events");
  return (await getJSON<ChurchEvent[]>(`/api/events?when=past&limit=${limit}`, [])).map(withEventDefaults);
}

export async function getEvent(slug: string): Promise<ChurchEvent | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("events", `event-${slug}`);
  if (!/^[-\w]+$/.test(slug)) return null;
  const event = await getJSON<ChurchEvent | null>(`/api/events/${slug}`, null);
  return event && withEventDefaults(event);
}

export async function getGivingCategories(): Promise<GivingCategory[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("giving");
  return getJSON("/api/giving-categories", []);
}

// ---------------------------------------------------------------- store

export type Product = {
  slug: string;
  name: string;
  category: string;
  category_label: string;
  summary: string;
  price: string;
  image_url: string | null;
  option_name: string;
  options: string[];
  stock_state: "in_stock" | "low" | "sold_out";
  stock_left: number | null;
  is_featured: boolean;
};

export type ProductDetail = Product & { description: string };

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("store");
  return getJSON("/api/store/products", []);
}

export async function getProduct(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("store");
  if (!/^[-\w]+$/.test(slug)) return null;
  return getJSON<ProductDetail | null>(`/api/store/products/${slug}`, null);
}

// ---------------------------------------------------------------- church content

export type Paged<T> = { count: number; page: number; pages: number; page_size: number; results: T[] };
export type Faq = { question: string; answer: string };
export type LiveStatus = { live: boolean; url: string; title: string; until: string | null };

export type SiteContent = {
  hero: { intro: string; image_url: string | null; image_alt: string; video_id: string };
  about: {
    welcome_heading: string;
    welcome: string[];
    mission: string;
    vision: string;
    history: string[];
    beliefs: string[];
  };
  visit: {
    intro: string;
    what_to_expect: string[];
    parking: string[];
    children: string[];
    accessibility: string[];
    faqs: Faq[];
  };
  giving_faqs: Faq[];
  live: LiveStatus;
  legal: { privacy: string[]; terms: string[] };
};

export const FALLBACK_CONTENT: SiteContent = {
  hero: {
    intro: "A family of believers who expect God to move. Come as you are and receive healing, freedom and a new beginning in Christ.",
    image_url: null,
    image_alt: "",
    video_id: "",
  },
  about: {
    welcome_heading: "A ministry of healing for families and nations",
    welcome: [
      "Heal The World Ministries International, home of Omega Family Church, is led by Apostle Chrispen Mahovo and Prophetess Yvonne Mahovo.",
    ],
    mission: "To carry the healing message of the Gospel to individuals, families, communities and nations.",
    vision: "Changing lives, reviving nations",
    history: [],
    beliefs: [],
  },
  visit: { intro: "Everyone is welcome.", what_to_expect: [], parking: [], children: [], accessibility: [], faqs: [] },
  giving_faqs: [],
  live: { live: false, url: "", title: "", until: null },
  legal: { privacy: [], terms: [] },
};

export type Leader = { slug: string; name: string; title: string; role: string; summary: string; photo_url: string | null };
export type LeaderDetail = Leader & { biography: string[]; ministry: string[] };

export type Sermon = {
  slug: string;
  title: string;
  speaker: string;
  series: string;
  topic: string;
  scripture: string;
  preached_on: string;
  summary: string;
  video_id: string;
  thumbnail_url: string | null;
  audio_src: string | null;
  is_featured: boolean;
};
export type SermonDetail = Sermon & { description: string[]; youtube_url: string; related: Sermon[] };
export type SermonFilters = { speakers: string[]; series: string[]; topics: string[]; years: number[] };

export type Ministry = {
  id: number;
  slug: string;
  name: string;
  summary: string;
  image_url: string | null;
  leader_name: string;
  meeting_times: string[];
};
export type MinistryDetail = Ministry & { description: string[] };

export type Branch = {
  id: number;
  slug: string;
  name: string;
  country: string;
  city: string;
  address: string;
  maps_url: string;
  pastor_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  service_times: string[];
  photo_url: string | null;
};
export type BranchDetail = Branch & {
  description: string[];
  events: { slug: string; title: string; starts_at: string; ends_at: string | null; location: string }[];
};

export type Post = {
  slug: string;
  title: string;
  kind: string;
  kind_label: string;
  topic: string;
  summary: string;
  scripture_ref: string;
  image_url: string | null;
  author: string;
  publish_at: string;
  is_featured: boolean;
};
export type PostDetail = Post & { scripture_text: string; body: string[]; more: Post[] };

export type Album = { slug: string; title: string; category: string; happened_on: string | null; cover_url: string | null; count: number };
export type AlbumItem = { id: number; image_url: string | null; video_id: string | null; thumbnail_url: string | null; caption: string };
export type AlbumDetail = Album & { description: string; items: AlbumItem[]; event: { slug: string; title: string } | null };

export type Testimony = { id: number; name: string; title: string; body: string; video_id: string | null; is_featured: boolean; published_at: string };

const NONE_PAGED = { count: 0, page: 1, pages: 1, page_size: 12, results: [] };
const okSlug = (slug: string) => /^[-\w]+$/.test(slug);

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return { ...FALLBACK_CONTENT, ...(await getJSON("/api/content/site", FALLBACK_CONTENT)) };
}

export async function getLeaders(): Promise<Leader[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return getJSON("/api/content/leaders", []);
}

export async function getLeader(slug: string): Promise<LeaderDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return okSlug(slug) ? getJSON<LeaderDetail | null>(`/api/content/leaders/${slug}`, null) : null;
}

export async function getSermons(query = ""): Promise<Paged<Sermon> & { filters: SermonFilters }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("sermons");
  return getJSON(`/api/content/sermons${query ? `?${query}` : ""}`, {
    ...NONE_PAGED,
    filters: { speakers: [], series: [], topics: [], years: [] },
  });
}

export async function getSermon(slug: string): Promise<SermonDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("sermons");
  return okSlug(slug) ? getJSON<SermonDetail | null>(`/api/content/sermons/${slug}`, null) : null;
}

export async function getLatestSermon(): Promise<Sermon | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("sermons");
  return getJSON<Sermon | null>("/api/content/sermons/latest", null);
}

export async function getMinistries(): Promise<Ministry[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return getJSON("/api/content/ministries", []);
}

export async function getMinistry(slug: string): Promise<MinistryDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return okSlug(slug) ? getJSON<MinistryDetail | null>(`/api/content/ministries/${slug}`, null) : null;
}

export async function getBranches(): Promise<Branch[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return getJSON("/api/content/branches", []);
}

export async function getBranch(slug: string): Promise<BranchDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return okSlug(slug) ? getJSON<BranchDetail | null>(`/api/content/branches/${slug}`, null) : null;
}

export async function getPosts(query = ""): Promise<Paged<Post> & { kinds: { value: string; label: string }[]; topics: string[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return getJSON(`/api/content/posts${query ? `?${query}` : ""}`, { ...NONE_PAGED, kinds: [], topics: [] });
}

export async function getPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return okSlug(slug) ? getJSON<PostDetail | null>(`/api/content/posts/${slug}`, null) : null;
}

export async function getAlbums(): Promise<Album[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("gallery");
  return getJSON("/api/content/albums", []);
}

export async function getAlbum(slug: string): Promise<AlbumDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("gallery");
  return okSlug(slug) ? getJSON<AlbumDetail | null>(`/api/content/albums/${slug}`, null) : null;
}

export async function getTestimonies(featured = false, page = 1): Promise<Paged<Testimony>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("testimonies");
  const q = new URLSearchParams();
  if (featured) q.set("featured", "1");
  if (page > 1) q.set("page", String(page));
  return getJSON(`/api/content/testimonies${q.size ? `?${q}` : ""}`, NONE_PAGED);
}
