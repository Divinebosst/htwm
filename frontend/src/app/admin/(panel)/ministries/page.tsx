"use client";

import ResourceAdmin, { Published, Thumb, type FieldDef } from "@/admin/ResourceAdmin";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", required: "Give the ministry a name.", placeholder: "e.g. Youth Ministry", full: true, max: 120 },
  { name: "summary", label: "One-line summary", type: "textarea", rows: 2, max: 240, required: "Write one line about the ministry.", full: true },
  { name: "description", label: "About the ministry", type: "textarea", full: true, hint: "Leave a blank line between paragraphs." },
  { name: "leader_name", label: "Led by", max: 120 },
  { name: "meeting_times", label: "When it meets", type: "textarea", rows: 3, hint: "One per line, e.g. Saturdays 2:00 PM, church hall." },
  { name: "image", label: "Picture", type: "image" },
  { name: "is_published", label: "Show on the website", type: "checkbox" },
];

export default function MinistriesAdminPage() {
  return (
    <ResourceAdmin
      title="Ministries"
      description="Ministries on the website. Visitors can ask to join; their messages arrive under Enquiries."
      endpoint="/admin/content/ministries"
      perm="content.edit"
      tags={["content"]}
      noun="ministry"
      fields={FIELDS}
      defaults={{ is_published: true }}
      sortable
      quickToggle="is_published"
      emptyText="Add a ministry and it will appear on the Ministries page and the home page."
      columns={[
        { label: "", className: "adm-thumb-cell", render: (m) => <Thumb url={m.image_url} /> },
        { label: "Ministry", render: (m) => <><span className="strong">{String(m.name)}</span><span className="sub">{String(m.leader_name || "")}</span></> },
        { label: "On the website", render: (m) => <Published item={m} /> },
      ]}
    />
  );
}
