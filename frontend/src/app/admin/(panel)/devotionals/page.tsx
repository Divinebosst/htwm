"use client";

import ResourceAdmin, { Published, dateTime, type FieldDef } from "@/admin/ResourceAdmin";
import { Pill } from "@/admin/ui";

const KINDS = [
  { value: "devotional", label: "Daily devotional" },
  { value: "prayer_points", label: "Prayer points" },
  { value: "announcement", label: "Announcement" },
  { value: "news", label: "Ministry news" },
  { value: "article", label: "Teaching" },
];

const FIELDS: FieldDef[] = [
  { name: "title", label: "Title", required: "Give it a title.", full: true, max: 160 },
  { name: "kind", label: "Type", type: "select", options: KINDS },
  { name: "topic", label: "Topic", placeholder: "e.g. Faith, Healing, Youth", max: 80 },
  { name: "scripture_ref", label: "Bible verse reference", placeholder: "e.g. Psalm 23:1", max: 80 },
  { name: "author", label: "Written by", max: 120 },
  { name: "scripture_text", label: "Bible verse", type: "textarea", rows: 3, full: true, hint: "Shown at the top." },
  { name: "summary", label: "One-line summary", type: "textarea", rows: 2, max: 300, full: true },
  { name: "body", label: "Text", type: "textarea", rows: 12, full: true, hint: "Leave a blank line between paragraphs. Start lines with “- ” for a list." },
  { name: "image", label: "Picture", type: "image", hint: "Optional." },
  { name: "is_published", label: "Show on the website", type: "checkbox" },
  { name: "is_featured", label: "Featured", type: "checkbox" },
  { name: "publish_at", label: "Publish from", type: "datetime", hint: "Leave empty to publish straight away, or pick a later time to schedule it (for example, a week of devotionals)." },
];

export default function DevotionalsAdminPage() {
  return (
    <ResourceAdmin
      title="Devotionals & news"
      description="Daily devotionals, prayer points, announcements and ministry news. Schedule posts ahead and they appear on their date."
      endpoint="/admin/content/posts"
      perm="posts.edit"
      tags={["posts"]}
      noun="post"
      fields={FIELDS}
      defaults={{ kind: "devotional", is_published: true }}
      tabs={[{ label: "All" }, ...KINDS.map((k) => ({ label: k.label, params: { kind: k.value } }))]}
      searchPlaceholder="Search title, topic…"
      quickToggle="is_published"
      emptyText="Write the first devotional or announcement."
      columns={[
        { label: "Post", render: (p) => <><span className="strong">{String(p.title)}</span><span className="sub">{[p.kind_label, p.topic].filter(Boolean).join(" · ")}</span></> },
        { label: "Publish from", render: (p) => dateTime(p.publish_at) },
        { label: "On the website", render: (p) => <span className="adm-pills"><Published item={p} />{p.is_featured ? <Pill tone="violet">Featured</Pill> : null}</span> },
      ]}
    />
  );
}
