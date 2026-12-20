"use client";

import ResourceAdmin, { Published, Thumb, shortDate, type FieldDef } from "@/admin/ResourceAdmin";
import { Pill } from "@/admin/ui";

const FIELDS: FieldDef[] = [
  { name: "title", label: "Title", required: "Give the sermon a title.", full: true, max: 160 },
  { name: "speaker", label: "Preacher", placeholder: "e.g. Apostle Chrispen Mahovo", max: 120 },
  { name: "preached_on", label: "Preached on", type: "date", required: "Choose the date." },
  { name: "series", label: "Series", hint: "Optional. Sermons in the same series are grouped.", max: 120 },
  { name: "topic", label: "Topic", placeholder: "e.g. Healing, Faith, Family", max: 80 },
  { name: "scripture", label: "Main scripture", placeholder: "e.g. Mark 5:25-34", max: 120 },
  { name: "youtube_url", label: "YouTube link", type: "url", placeholder: "https://youtu.be/…", hint: "The video plays on the sermon page." },
  { name: "summary", label: "One-line summary", type: "textarea", rows: 2, max: 300, full: true },
  { name: "description", label: "Sermon notes", type: "textarea", hint: "Optional. Leave a blank line between paragraphs.", full: true },
  { name: "audio", label: "Audio (MP3)", type: "audio", urlKey: "audio_file_url", hint: "Optional, up to 80 MB. Or paste a link below." },
  { name: "audio_url", label: "Or a link to the audio", type: "url", full: true },
  { name: "thumbnail", label: "Picture", type: "image", hint: "Optional. Without one, the YouTube picture is used." },
  { name: "is_published", label: "Show on the website", type: "checkbox" },
  { name: "is_featured", label: "Show as the latest sermon on the home page", type: "checkbox" },
  { name: "publish_at", label: "Publish from", type: "datetime", hint: "Leave empty to publish straight away, or pick a later time to schedule it." },
];

export default function SermonsAdminPage() {
  return (
    <ResourceAdmin
      title="Sermons"
      description="Sermons on the Sermons page, with video, audio and notes. Hidden or scheduled sermons stay off the website until their time."
      endpoint="/admin/content/sermons"
      perm="sermons.edit"
      tags={["sermons"]}
      noun="sermon"
      fields={FIELDS}
      defaults={{ is_published: true, preached_on: new Date().toISOString().slice(0, 10) }}
      searchPlaceholder="Search title, preacher, series…"
      quickToggle="is_published"
      emptyText="Add the first sermon with its YouTube link and it will appear on the Sermons page."
      columns={[
        { label: "", className: "adm-thumb-cell", render: (s) => <Thumb url={s.thumbnail_url} /> },
        { label: "Sermon", render: (s) => <><span className="strong">{String(s.title)}</span><span className="sub">{[s.speaker, s.series].filter(Boolean).join(" · ")}</span></> },
        { label: "Preached", render: (s) => shortDate(s.preached_on) },
        { label: "Has", render: (s) => <span className="adm-pills">{s.youtube_url ? <Pill tone="info">Video</Pill> : null}{s.audio_url || s.audio_file_url ? <Pill tone="info">Audio</Pill> : null}</span> },
        { label: "On the website", render: (s) => <span className="adm-pills"><Published item={s} />{s.is_featured ? <Pill tone="violet">Home page</Pill> : null}</span> },
      ]}
    />
  );
}
