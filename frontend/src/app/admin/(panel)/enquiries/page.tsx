"use client";

import ResourceAdmin, { dateTime, shortDate, type FieldDef } from "@/admin/ResourceAdmin";
import { Pill } from "@/admin/ui";

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "closed", label: "Closed" },
];

const FIELDS: FieldDef[] = [
  { name: "created_at", label: "Sent", type: "readonly", format: (v) => dateTime(v) },
  { name: "kind_label", label: "About", type: "readonly",
    format: (v, e) => [v, e.ministry_name, e.branch_name].filter(Boolean).join(": ") },
  { name: "name", label: "Name", type: "readonly" },
  { name: "phone", label: "Phone", type: "readonly",
    format: (v) => (v ? <a href={`tel:${String(v).replace(/[^\d+]/g, "")}`}>{String(v)}</a> : "—") },
  { name: "email", label: "Email", type: "readonly", format: (v) => (v ? <a href={`mailto:${v}`}>{String(v)}</a> : "—") },
  { name: "visit_date", label: "Planning to visit on", type: "readonly", format: (v) => (v ? shortDate(v) : "—") },
  { name: "message", label: "Message", type: "readonly", full: true },
  { name: "status", label: "Status", type: "select", options: STATUSES },
  { name: "staff_notes", label: "Notes for staff", type: "textarea", rows: 3, full: true, hint: "e.g. who called them and when." },
];

export default function EnquiriesAdminPage() {
  return (
    <ResourceAdmin
      title="Enquiries"
      description="Messages from the Contact, Plan your visit, ministry and branch pages. Mark them as contacted once someone has replied."
      endpoint="/admin/content/enquiries"
      perm="enquiries.view"
      writePerm="enquiries.edit"
      tags={[]}
      noun="enquiry"
      fields={FIELDS}
      canCreate={false}
      tabs={[{ label: "New", params: { status: "new" } }, { label: "Contacted", params: { status: "contacted" } },
        { label: "Closed", params: { status: "closed" } }, { label: "All" }]}
      searchPlaceholder="Search name, phone, message…"
      emptyText="Messages sent from the website will appear here."
      columns={[
        { label: "From", render: (e) => <><span className="strong">{String(e.name)}</span><span className="sub">{String(e.phone || e.email || "")}</span></> },
        { label: "About", render: (e) => <><span>{String(e.kind_label)}</span><span className="sub">{String(e.ministry_name || e.branch_name || (e.visit_date ? `Visiting ${shortDate(e.visit_date)}` : ""))}</span></> },
        { label: "Sent", render: (e) => dateTime(e.created_at) },
        { label: "Status", render: (e) => (e.status === "new" ? <Pill tone="warn">New</Pill> : e.status === "contacted" ? <Pill tone="info">Contacted</Pill> : <Pill tone="muted">Closed</Pill>) },
      ]}
    />
  );
}
