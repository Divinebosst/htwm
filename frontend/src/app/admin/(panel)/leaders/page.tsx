"use client";

import ResourceAdmin, { Published, Thumb, type FieldDef } from "@/admin/ResourceAdmin";

const FIELDS: FieldDef[] = [
  { name: "title", label: "Title", placeholder: "e.g. Apostle, Prophetess, Pastor", max: 60 },
  { name: "name", label: "Name", required: "Enter their name.", max: 120 },
  { name: "role", label: "Role", placeholder: "e.g. Founder and Senior Pastor", full: true, max: 140 },
  { name: "photo", label: "Portrait", type: "image", hint: "A portrait photo, ideally taller than wide (4:5)." },
  { name: "summary", label: "Short introduction", type: "textarea", rows: 2, max: 300, full: true, hint: "Shown at the top of their profile page and when the page is shared." },
  { name: "biography", label: "Biography", type: "textarea", rows: 8, full: true, hint: "Leave a blank line between paragraphs." },
  { name: "ministry", label: "Ministry and calling", type: "textarea", full: true, hint: "Optional." },
  { name: "is_published", label: "Show on the website", type: "checkbox", hint: "The home and About pages always show the leaders' photo. Once a leader is shown, a link to their profile appears on the About page." },
];

export default function LeadersAdminPage() {
  return (
    <ResourceAdmin
      title="Leaders"
      description="The leaders on the About page, each with their own profile page. Use the arrows to change the order."
      endpoint="/admin/content/leaders"
      perm="content.edit"
      tags={["content"]}
      noun="leader"
      fields={FIELDS}
      sortable
      quickToggle="is_published"
      emptyText="Add a leader with a portrait and biography."
      intro={() => <p className="adm-card-note">Please only publish biographies and photos the leaders have approved.</p>}
      columns={[
        { label: "", className: "adm-thumb-cell", render: (l) => <Thumb url={l.photo_url} /> },
        { label: "Leader", render: (l) => <><span className="strong">{`${l.title} ${l.name}`.trim()}</span><span className="sub">{String(l.role || "")}</span></> },
        { label: "On the website", render: (l) => <Published item={l} /> },
      ]}
    />
  );
}
