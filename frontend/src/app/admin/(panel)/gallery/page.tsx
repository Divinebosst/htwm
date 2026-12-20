"use client";

import { useState } from "react";
import { refreshPublicSite } from "@/app/admin/actions";
import { ApiError, api } from "@/admin/api";
import ResourceAdmin, { Published, Thumb, shortDate, type FieldDef, type Item } from "@/admin/ResourceAdmin";
import { ErrorNote, Loading, useToast } from "@/admin/ui";
import { useApi } from "@/admin/useApi";

type EventOption = { id: number; title: string; starts_at: string };

export default function GalleryAdminPage() {
  const events = useApi<EventOption[]>("/admin/events?when=all");
  const fields: FieldDef[] = [
    { name: "title", label: "Album title", required: "Give the album a title.", full: true, max: 140 },
    { name: "category", label: "Category", placeholder: "e.g. Crusades, Youth, Conferences", max: 60 },
    { name: "happened_on", label: "Date", type: "date", nullable: true },
    { name: "event", label: "Event", type: "select", nullable: true, hint: "Optional. Links the album to the event's page.",
      options: (events.data ?? []).map((e) => ({ value: String(e.id), label: `${e.title} (${shortDate(e.starts_at)})` })) },
    { name: "description", label: "About the album", type: "textarea", rows: 3, full: true },
    { name: "cover", label: "Cover picture", type: "image", hint: "Optional. Without one, the first photo is used." },
    { name: "is_published", label: "Show on the website", type: "checkbox" },
  ];
  return (
    <ResourceAdmin
      title="Photos & videos"
      description="Albums for the gallery. Add an album, then add photos (many at once) and YouTube videos to it."
      endpoint="/admin/content/albums"
      perm="gallery.edit"
      tags={["gallery"]}
      noun="album"
      fields={fields}
      defaults={{ is_published: false }}
      sortable
      quickToggle="is_published"
      searchPlaceholder="Search albums…"
      emptyText="Create the first album, then add photos to it."
      intro={(item) => (item ? null : <p className="adm-card-note">Save the album first. You can then add photos and videos to it.</p>)}
      extra={(album) => <AlbumItems album={album} />}
      columns={[
        { label: "", className: "adm-thumb-cell", render: (a) => <Thumb url={a.cover_url} /> },
        { label: "Album", render: (a) => <><span className="strong">{String(a.title)}</span><span className="sub">{[a.category, a.happened_on && shortDate(a.happened_on)].filter(Boolean).join(" · ")}</span></> },
        { label: "Items", className: "num", render: (a) => String(a.count ?? 0) },
        { label: "On the website", render: (a) => <Published item={a} /> },
      ]}
    />
  );
}

type AlbumItem = { id: number; image_url: string | null; video_url: string; caption: string; sort_order: number };

function AlbumItems({ album }: { album: Item }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<AlbumItem[]>(`/admin/content/album-items?album=${album.id}`);
  const [busy, setBusy] = useState(false);
  const [video, setVideo] = useState("");
  const [failure, setFailure] = useState<ApiError | null>(null);

  async function done(message: string) {
    await refreshPublicSite(["gallery"]);
    toast(message);
    reload();
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setFailure(null);
    const fd = new FormData();
    for (const f of Array.from(files).slice(0, 60)) fd.append("files", f);
    try {
      const res = await api<{ added: number; errors: string[] }>(`/admin/content/albums/${album.id}/photos`, { method: "POST", form: fd });
      if (res.errors.length) toast(`Some files were skipped: ${res.errors.join("; ")}`, "bad");
      await done(`${res.added} ${res.added === 1 ? "photo" : "photos"} added.`);
    } catch (err) {
      setFailure(err as ApiError);
    } finally {
      setBusy(false);
    }
  }

  async function addVideo() {
    if (!video.trim()) return;
    setFailure(null);
    try {
      await api("/admin/content/album-items", { method: "POST", json: { album: album.id, video_url: video.trim(), sort_order: (data?.length ?? 0) + 1 } });
      setVideo("");
      await done("Video added.");
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  async function caption(item: AlbumItem, text: string) {
    if (text === item.caption) return;
    try {
      await api(`/admin/content/album-items/${item.id}`, { method: "PATCH", json: { caption: text } });
      await done("Caption saved.");
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  async function remove(item: AlbumItem) {
    try {
      await api(`/admin/content/album-items/${item.id}`, { method: "DELETE" });
      await done("Removed from the album.");
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  return (
    <section className="adm-extra" aria-label="Photos and videos in this album">
      <h3>Photos and videos</h3>
      {failure && <ErrorNote error={failure} />}
      <div className="field">
        <label htmlFor="al-files">Add photos</label>
        <input id="al-files" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        <span className="hint">{busy ? "Uploading… please wait." : "Choose up to 60 at a time. They are resized for the web automatically."}</span>
      </div>
      <div className="adm-filters">
        <div className="field grow">
          <label htmlFor="al-video">Add a YouTube video</label>
          <input id="al-video" type="url" value={video} placeholder="https://youtu.be/…" onChange={(e) => setVideo(e.target.value)} />
        </div>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={addVideo} disabled={!video.trim()}>Add video</button>
      </div>
      {error && <ErrorNote error={error} onRetry={reload} />}
      {loading && !data ? <Loading /> : (
        <ul className="adm-photos" aria-label="In this album">
          {(data ?? []).map((item) => (
            <li key={item.id} className="adm-photo">
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image_url} alt={item.caption || "Photo"} />
              ) : <span className="adm-photo-video">Video</span>}
              <button type="button" className="adm-photo-del" aria-label="Remove" onClick={() => remove(item)}>×</button>
              <input defaultValue={item.caption} placeholder="Caption" aria-label="Caption" maxLength={200}
                onBlur={(e) => caption(item, e.target.value.trim())} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
