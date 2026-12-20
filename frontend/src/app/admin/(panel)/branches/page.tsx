"use client";

import ResourceAdmin, { Published, Thumb, type FieldDef } from "@/admin/ResourceAdmin";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", required: "Give the branch a name.", placeholder: "e.g. Omega Family Church, Harare", full: true, max: 120 },
  { name: "city", label: "City or town", required: "Enter the city or town.", max: 80 },
  { name: "country", label: "Country", required: "Enter the country.", max: 60 },
  { name: "address", label: "Address", type: "textarea", rows: 3, max: 300 },
  { name: "maps_url", label: "Google Maps link", type: "url", hint: "Open the place in Google Maps, tap Share and paste the link." },
  { name: "pastor_name", label: "Pastor", max: 120 },
  { name: "phone", label: "Phone", type: "tel", max: 30 },
  { name: "whatsapp", label: "WhatsApp number", type: "tel", hint: "With the country code, e.g. 263771234567.", max: 20 },
  { name: "email", label: "Email", type: "email" },
  { name: "service_times", label: "Service times", type: "textarea", rows: 3, hint: "One per line, e.g. Sunday 10:00 AM." },
  { name: "description", label: "About the branch", type: "textarea", full: true },
  { name: "photo", label: "Photo", type: "image" },
  { name: "is_published", label: "Show on the website", type: "checkbox" },
];

export default function BranchesAdminPage() {
  return (
    <ResourceAdmin
      title="Branches"
      description="The branch directory on the website, with addresses, pastors and service times."
      endpoint="/admin/content/branches"
      perm="content.edit"
      tags={["content"]}
      noun="branch"
      fields={FIELDS}
      defaults={{ is_published: true, country: "Zimbabwe" }}
      sortable
      quickToggle="is_published"
      searchPlaceholder="Search name, city, country…"
      emptyText="Add a branch and the Branches page appears on the website."
      columns={[
        { label: "", className: "adm-thumb-cell", render: (b) => <Thumb url={b.photo_url} /> },
        { label: "Branch", render: (b) => <><span className="strong">{String(b.name)}</span><span className="sub">{`${b.city}, ${b.country}`}</span></> },
        { label: "Pastor", render: (b) => String(b.pastor_name || "—") },
        { label: "On the website", render: (b) => <Published item={b} /> },
      ]}
    />
  );
}
