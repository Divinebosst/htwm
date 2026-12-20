"use client";

import { useState } from "react";
import { refreshPublicSite } from "@/app/admin/actions";
import { ApiError, api } from "@/admin/api";
import { useAuth } from "@/admin/auth";
import { dateTime, toLocalInput } from "@/admin/ResourceAdmin";
import { ErrorNote, Field, Loading, NoAccess, PageHeader, Pill, useToast } from "@/admin/ui";
import { useApi } from "@/admin/useApi";

type Live = {
  live_now: boolean;
  live_until: string | null;
  live_url: string;
  live_title: string;
  youtube_channel_id: string;
  status: { live: boolean; url: string; title: string; until: string | null };
};

export default function LiveAdminPage() {
  const { can } = useAuth();
  const allowed = can("live.edit");
  const { data, error, loading, reload } = useApi<Live>(allowed ? "/admin/content/live" : null);
  if (!allowed) return <NoAccess />;
  return (
    <>
      <PageHeader title="Live stream"
        description="Switch on “Live now” when a service is streaming. A red Live badge appears on the website and the Watch page shows the stream." />
      {error && <ErrorNote error={error} onRetry={reload} />}
      {loading && !data ? <Loading /> : data ? <LiveForm key={JSON.stringify(data)} data={data} reload={reload} /> : null}
    </>
  );
}

function LiveForm({ data, reload }: { data: Live; reload: () => void }) {
  const toast = useToast();
  const [url, setUrl] = useState(data.live_url);
  const [title, setTitle] = useState(data.live_title);
  // Only an end time that is still ahead (the badge is on now) is worth showing
  const [until, setUntil] = useState(data.live_now && data.status.live ? toLocalInput(data.live_until) : "");
  const [channel, setChannel] = useState(data.youtube_channel_id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(extra: Record<string, unknown>, message: string) {
    setBusy(true);
    setFailure(null);
    setErrors({});
    try {
      const end = until ? new Date(until) : null;
      await api("/admin/content/live", { method: "PATCH", json: {
        live_url: url.trim(), live_title: title.trim(), youtube_channel_id: channel.trim(),
        // An end time already past is left out (going live then switches off by itself after three hours)
        ...(end && end.getTime() > Date.now() ? { live_until: end.toISOString() } : {}),
        ...extra,
      } });
      await refreshPublicSite(["content"]);
      toast(message);
      reload();
    } catch (err) {
      const e = err as ApiError;
      setErrors(e.fields);
      setFailure(e);
      setBusy(false);
    }
  }

  const live = data.status.live;
  const manual = data.live_now && live;
  return (
    <section className="adm-card adm-live" aria-label="Live stream">
      <div className="adm-live-state">
        {live ? <Pill tone="bad">● Live now</Pill> : <Pill tone="muted">Not live</Pill>}
        <span>
          {manual ? `Switched on${data.live_until ? `, goes off by itself at ${dateTime(data.live_until)}` : ""}.`
            : live ? "Found live on the church's YouTube channel." : "The website shows the next service times instead."}
        </span>
      </div>
      {failure && !Object.keys(errors).length && <ErrorNote error={failure} />}
      <div className="adm-form">
        <Field label="Link to the stream" htmlFor="lv-url" error={errors.live_url} full
          hint="The YouTube or Facebook link of today's live video. YouTube links play right on the website.">
          <input id="lv-url" type="url" value={url} placeholder="https://www.youtube.com/live/…" onChange={(e) => setUrl(e.target.value)} />
        </Field>
        <Field label="Title" htmlFor="lv-title" error={errors.live_title} hint="e.g. Sunday Service">
          <input id="lv-title" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Switch off by itself at" htmlFor="lv-until" error={errors.live_until}
          hint="Leave empty to switch off three hours after going live.">
          <input id="lv-until" type="datetime-local" value={until} onChange={(e) => setUntil(e.target.value)} />
        </Field>
      </div>
      <div className="adm-actions">
        {manual ? (
          <>
            <button type="button" className="adm-btn adm-btn-danger" disabled={busy}
              onClick={() => save({ live_now: false }, "Live badge switched off.")}>End live stream</button>
            <button type="button" className="adm-btn adm-btn-ghost" disabled={busy}
              onClick={() => save({}, "Saved.")}>Save changes</button>
          </>
        ) : (
          <button type="button" className="adm-btn adm-btn-primary" disabled={busy || !url.trim()}
            onClick={() => save({ live_now: true }, "You're live. The website now shows the stream.")}>Go live</button>
        )}
      </div>
      <details className="adm-card-note">
        <summary>Automatic detection (optional)</summary>
        <p>With the church&apos;s YouTube channel ID below, and a YouTube API key set up on the server, the website notices a YouTube
          live stream by itself (checked every few minutes).</p>
        <div className="adm-filters">
          <div className="field grow">
            <label htmlFor="lv-channel">YouTube channel ID</label>
            <input id="lv-channel" value={channel} placeholder="UC…" maxLength={40} onChange={(e) => setChannel(e.target.value)} />
          </div>
          <button type="button" className="adm-btn adm-btn-ghost" disabled={busy} onClick={() => save({}, "Saved.")}>Save</button>
        </div>
      </details>
    </section>
  );
}
