"use client";

import ResourceAdmin, { dateTime, type FieldDef } from "@/admin/ResourceAdmin";
import { Pill } from "@/admin/ui";

const STATUSES = [
  { value: "pending", label: "Waiting for review" },
  { value: "approved", label: "Published" },
  { value: "rejected", label: "Not published" },
];

const FIELDS: FieldDef[] = [
  { name: "submitted_at", label: "Sent", type: "readonly", format: (v) => dateTime(v) },
  { name: "consent", label: "Agreed to publication", type: "checkbox",
    hint: "Only tick this if the person agreed to their testimony being shown on the website." },
  { name: "name", label: "Name", max: 120 },
  { name: "contact", label: "Phone or email", hint: "Private: never shown on the website.", max: 120 },
  { name: "is_anonymous", label: "Show as “A church member”", type: "checkbox" },
  { name: "title", label: "Title", full: true, max: 140 },
  { name: "body", label: "Testimony", type: "textarea", rows: 8, full: true, required: "The testimony can't be empty.", max: 4000,
    hint: "You may correct spelling, but keep the person's words." },
  { name: "video_url", label: "Video link (YouTube)", type: "url", full: true },
  { name: "status", label: "Status", type: "select", options: STATUSES },
  { name: "is_featured", label: "Show on the home page", type: "checkbox", showIf: (f) => f.status === "approved" },
  { name: "staff_notes", label: "Notes for staff", type: "textarea", rows: 3, full: true, hint: "Never shown on the website." },
];

export default function TestimoniesAdminPage() {
  return (
    <ResourceAdmin
      title="Testimonies"
      description="Testimonies sent from the website wait here for review. Nothing is published until you choose Published, and only with the person's agreement."
      endpoint="/admin/content/testimonies"
      perm="testimonies.review"
      tags={["testimonies"]}
      noun="testimony"
      fields={FIELDS}
      defaults={{ status: "pending", consent: false }}
      tabs={[{ label: "Waiting", params: { status: "pending" } }, { label: "Published", params: { status: "approved" } },
        { label: "Not published", params: { status: "rejected" } }, { label: "All" }]}
      searchPlaceholder="Search name or words…"
      emptyText="New testimonies from the website will appear here."
      columns={[
        { label: "Testimony", render: (t) => <><span className="strong">{String(t.title || String(t.body).slice(0, 70) + (String(t.body).length > 70 ? "…" : ""))}</span><span className="sub">{String(t.display_name)}{t.video_url ? " · video" : ""}</span></> },
        { label: "Sent", render: (t) => dateTime(t.submitted_at) },
        { label: "Status", render: (t) => <span className="adm-pills">
          {t.status === "approved" ? <Pill tone="ok">Published</Pill> : t.status === "rejected" ? <Pill tone="muted">Not published</Pill> : <Pill tone="warn">Waiting</Pill>}
          {!t.consent ? <Pill tone="bad">No consent</Pill> : null}
          {t.is_featured ? <Pill tone="violet">Home page</Pill> : null}
        </span> },
      ]}
    />
  );
}
