"use client";

import { useState } from "react";
import { refreshPublicSite } from "@/app/admin/actions";
import { ApiError, api } from "@/admin/api";
import { useAuth } from "@/admin/auth";
import ResourceAdmin, { FieldInput, Published, type FieldDef, type Item } from "@/admin/ResourceAdmin";
import { ErrorNote, Loading, NoAccess, PageHeader, useToast } from "@/admin/ui";
import { useApi } from "@/admin/useApi";

type Site = Item & { hero_image_url: string | null };

const SECTIONS: { title: string; note: string; fields: FieldDef[] }[] = [
  {
    title: "Home page welcome",
    note: "Under “Changing lives. Reviving nations.” A photo or video replaces the service-times card beside the headline.",
    fields: [
      { name: "hero_intro", label: "Welcome sentence", type: "textarea", rows: 3, max: 400, full: true },
      { name: "hero_image", label: "Photo (optional)", type: "image", hint: "A wide photo of a service works well." },
      { name: "hero_image_alt", label: "Describe the photo", hint: "For visitors using screen readers, e.g. “The congregation worshipping”.", max: 200 },
      { name: "hero_video_url", label: "YouTube video (optional)", type: "url", full: true, hint: "Visitors tap the photo to play it." },
    ],
  },
  {
    title: "About us",
    note: "The welcome on the home and About pages. Our story and What we believe stay hidden until filled in.",
    fields: [
      { name: "welcome_heading", label: "Welcome heading", max: 140, full: true },
      { name: "welcome_text", label: "Welcome text", type: "textarea", rows: 6, full: true, hint: "Leave a blank line between paragraphs." },
      { name: "vision", label: "Our vision", max: 200 },
      { name: "mission", label: "Our mission", type: "textarea", rows: 3 },
      { name: "history", label: "Our story", type: "textarea", rows: 8, full: true, hint: "How the ministry began. Leave a blank line between paragraphs." },
      { name: "beliefs", label: "What we believe", type: "textarea", rows: 8, full: true, hint: "One belief per line." },
    ],
  },
  {
    title: "Plan your visit",
    note: "Each part appears on the Plan your visit page once it's filled in.",
    fields: [
      { name: "visit_intro", label: "Introduction", type: "textarea", rows: 2, full: true },
      { name: "what_to_expect", label: "What to expect", type: "textarea", rows: 4, full: true, hint: "What happens in a service and how long it lasts." },
      { name: "parking", label: "Parking", type: "textarea", rows: 3 },
      { name: "children", label: "Children", type: "textarea", rows: 3 },
      { name: "accessibility", label: "Accessibility", type: "textarea", rows: 3, full: true, hint: "Ramps, seating, help for visitors with disabilities." },
    ],
  },
  {
    title: "Privacy policy and terms",
    note: "Draft text has been added. Please have it checked before relying on it.",
    fields: [
      { name: "privacy_policy", label: "Privacy policy", type: "textarea", rows: 10, full: true },
      { name: "terms", label: "Terms of use", type: "textarea", rows: 10, full: true },
    ],
  },
];

export default function WebsiteTextPage() {
  const { can } = useAuth();
  const allowed = can("content.edit");
  const { data, error, loading, reload } = useApi<Site>(allowed ? "/admin/content/site" : null);
  if (!allowed) return <NoAccess />;
  return (
    <>
      <PageHeader title="Website text" description="Words and pictures on the home, About and Plan your visit pages, and the legal pages." />
      {error && <ErrorNote error={error} onRetry={reload} />}
      {loading && !data ? <Loading /> : data ? SECTIONS.map((s) => (
        <SiteSection key={`${s.title}${JSON.stringify(data)}`} section={s} data={data} onSaved={reload} />
      )) : null}
      <section className="adm-card adm-section">
        <ResourceAdmin
          bare
          title="Questions and answers"
          description=""
          endpoint="/admin/content/faqs"
          perm="content.edit"
          tags={["content"]}
          noun="question"
          fields={[
            { name: "section", label: "Page", type: "select", options: [{ value: "visit", label: "Plan your visit" }, { value: "giving", label: "Giving" }] },
            { name: "question", label: "Question", required: "Write the question.", full: true, max: 200 },
            { name: "answer", label: "Answer", type: "textarea", rows: 4, required: "Write the answer.", full: true },
            { name: "is_published", label: "Show on the website", type: "checkbox" },
          ]}
          defaults={{ section: "visit", is_published: true }}
          tabs={[{ label: "Plan your visit", params: { section: "visit" } }, { label: "Giving", params: { section: "giving" } }]}
          sortable
          quickToggle="is_published"
          emptyText="Questions added here appear on that page."
          columns={[
            { label: "Question", render: (f) => <span className="strong">{String(f.question)}</span> },
            { label: "On the website", render: (f) => <Published item={f} /> },
          ]}
        />
      </section>
    </>
  );
}

function SiteSection({ section, data, onSaved }: { section: (typeof SECTIONS)[number]; data: Site; onSaved: () => void }) {
  const toast = useToast();
  const textFields = section.fields.filter((f) => f.type !== "image");
  const initial = Object.fromEntries(textFields.map((f) => [f.name, String(data[f.name] ?? "")]));
  const [form, setForm] = useState<Record<string, string>>(initial);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const changed = file !== null || textFields.some((f) => form[f.name] !== initial[f.name]);

  async function save() {
    setBusy(true);
    setFailure(null);
    setErrors({});
    try {
      await api("/admin/content/site", { method: "PATCH", json: Object.fromEntries(textFields.map((f) => [f.name, form[f.name].trim()])) });
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        await api("/admin/content/site/files", { method: "POST", form: fd });
      }
      await refreshPublicSite(["content"]);
      toast(`${section.title}: saved. The website is up to date.`);
      onSaved();
    } catch (err) {
      const e = err as ApiError;
      setErrors(e.fields);
      setFailure(e);
      setBusy(false);
    }
  }

  async function removeImage() {
    try {
      await api("/admin/content/site/files?field=hero_image", { method: "DELETE" });
      await refreshPublicSite(["content"]);
      toast("Photo removed.");
      onSaved();
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  return (
    <section className="adm-card adm-section" aria-label={section.title}>
      <div className="adm-card-head">
        <h2>{section.title}</h2>
        <span className="adm-card-note">{section.note}</span>
      </div>
      {failure && !Object.keys(errors).length && <ErrorNote error={failure} />}
      <div className="adm-form">
        {section.fields.map((f) => (
          <FieldInput key={f.name} def={f} value={form[f.name]} item={data} error={errors[f.name]} disabled={busy}
            onChange={(v) => setForm((all) => ({ ...all, [f.name]: String(v) }))}
            file={file} onFile={setFile} onRemoveFile={f.type === "image" ? removeImage : undefined} />
        ))}
      </div>
      <div className="adm-actions" style={{ marginTop: 18 }}>
        <button type="button" className="adm-btn adm-btn-primary" disabled={busy || !changed} onClick={save}>
          {busy ? "Saving…" : changed ? "Save" : "No changes"}
        </button>
      </div>
    </section>
  );
}
