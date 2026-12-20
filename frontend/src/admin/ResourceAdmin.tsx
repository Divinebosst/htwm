"use client";

/*
  One building block for the content pages of the admin (sermons, leaders,
  ministries, branches, devotionals, albums, testimonies, enquiries, FAQs).

  It lists the items from /api/admin/content/<thing>, opens them in the side
  panel used everywhere else in the admin, and saves, deletes, uploads pictures
  or audio, shows or hides items on the website and changes their order.
  Each page only describes its fields and table columns.
*/

import { useState } from "react";
import { refreshPublicSite } from "@/app/admin/actions";
import { ApiError, api } from "./api";
import { useAuth } from "./auth";
import { ConfirmButton, Drawer, Empty, ErrorNote, Field, Loading, NoAccess, PageHeader, Pill, useToast } from "./ui";
import { useApi } from "./useApi";

export type Item = { id: number; [key: string]: unknown };
type Value = string | boolean;
type Form = Record<string, Value>;

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "url" | "email" | "tel" | "date" | "datetime" | "number" | "select" | "checkbox"
    | "image" | "audio" | "readonly";
  hint?: React.ReactNode;
  /** Message shown when the field is left empty */
  required?: string;
  full?: boolean;
  rows?: number;
  max?: number;
  placeholder?: string;
  options?: { value: string; label: string }[];
  /** For pictures and audio: the key holding the current file's address (default "<name>_url") */
  urlKey?: string;
  /** Empty means "none" (sent as null), for optional dates, numbers and links to other items */
  nullable?: boolean;
  /** Shown read-only (for type "readonly"): how to display the value */
  format?: (value: unknown, item: Item) => React.ReactNode;
  showIf?: (form: Form) => boolean;
};

export type Column = { label: string; render: (item: Item) => React.ReactNode; className?: string };
export type Tab = { label: string; params?: Record<string, string> };

type Props = {
  title: string;
  description: React.ReactNode;
  /** e.g. "/admin/content/sermons" */
  endpoint: string;
  perm: string;
  writePerm?: string;
  /** Public pages to refresh after a change */
  tags: string[];
  fields: FieldDef[];
  columns: Column[];
  /** "sermon", "leader"… used in buttons and messages */
  noun: string;
  defaults?: Form;
  tabs?: Tab[];
  searchPlaceholder?: string;
  canCreate?: boolean;
  canDelete?: boolean;
  /** Up and down buttons that change "sort_order" */
  sortable?: boolean;
  /** A Show/Hide button in the list for this yes/no field */
  quickToggle?: string;
  emptyText?: React.ReactNode;
  /** Extra content in the side panel for an item that already exists */
  extra?: (item: Item, done: () => void) => React.ReactNode;
  /** Shown at the top of the side panel */
  intro?: (item: Item | null) => React.ReactNode;
  /** Bare: no page heading (when used as a section of another page) */
  bare?: boolean;
};

export default function ResourceAdmin(props: Props) {
  const { can } = useAuth();
  const { endpoint, perm, writePerm, tabs, sortable, quickToggle, columns, noun, bare } = props;
  const allowed = can(perm);
  const canWrite = can(writePerm ?? perm);
  const [tab, setTab] = useState(0);
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [moving, setMoving] = useState(false);
  const toast = useToast();

  const params = new URLSearchParams(tabs?.[tab]?.params ?? {});
  if (q) params.set("q", q);
  const path = `${endpoint}${params.size ? `?${params}` : ""}`;
  const { data, error, loading, reload } = useApi<Item[]>(allowed ? path : null);
  if (!allowed) return bare ? null : <NoAccess />;

  const canReorder = sortable && canWrite && !q && data && data.length > 1;

  async function move(index: number, by: number) {
    if (!data) return;
    const list = [...data];
    const [item] = list.splice(index, 1);
    list.splice(index + by, 0, item);
    setMoving(true);
    try {
      // Number them 10, 20, 30… so there is room to add one in between later
      await Promise.all(list.map((it, i) => (it.sort_order === (i + 1) * 10 ? null
        : api(`${endpoint}/${it.id}`, { method: "PATCH", json: { sort_order: (i + 1) * 10 } }))));
      await refreshPublicSite(props.tags);
    } catch (err) {
      toast((err as ApiError).message, "bad");
    } finally {
      setMoving(false);
      reload();
    }
  }

  async function toggle(item: Item) {
    if (!quickToggle) return;
    try {
      await api(`${endpoint}/${item.id}`, { method: "PATCH", json: { [quickToggle]: !item[quickToggle] } });
      await refreshPublicSite(props.tags);
      toast(item[quickToggle] ? "Hidden from the website." : "Now showing on the website.");
      reload();
    } catch (err) {
      toast((err as ApiError).message, "bad");
    }
  }

  const head = (
    <PageHeader
      title={props.title}
      description={props.description}
      actions={canWrite && props.canCreate !== false ? (
        <button type="button" className="adm-btn adm-btn-gold" onClick={() => setEditing("new")}>Add {noun}</button>
      ) : undefined}
    />
  );

  return (
    <>
      {bare ? (
        <div className="adm-card-head">
          <h2>{props.title}</h2>
          {canWrite && props.canCreate !== false && (
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setEditing("new")}>Add {noun}</button>
          )}
        </div>
      ) : head}

      {(tabs || props.searchPlaceholder) && (
        <div className="adm-res-tools">
          {tabs && (
            <div className="adm-tabs" role="group" aria-label="Show">
              {tabs.map((t, i) => (
                <button key={t.label} type="button" className="adm-tab" aria-pressed={tab === i} onClick={() => setTab(i)}>{t.label}</button>
              ))}
            </div>
          )}
          {props.searchPlaceholder && (
            <form className="adm-res-search" role="search" onSubmit={(e) => { e.preventDefault(); setQ(typed.trim()); }}>
              <input type="search" value={typed} placeholder={props.searchPlaceholder} aria-label="Search"
                onChange={(e) => { setTyped(e.target.value); if (!e.target.value) setQ(""); }}
                onBlur={() => setQ(typed.trim())} />
            </form>
          )}
        </div>
      )}

      {error && <ErrorNote error={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : data && data.length === 0 ? (
        <Empty title={q ? "Nothing found" : "Nothing here yet"}>{q ? "Try another word." : props.emptyText}</Empty>
      ) : data ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                {columns.map((c) => <th key={c.label} className={c.className}>{c.label}</th>)}
                {quickToggle && canWrite && <th><span className="sr-only">Show or hide</span></th>}
                {canReorder && <th><span className="sr-only">Order</span></th>}
              </tr>
            </thead>
            <tbody>
              {data.map((item, i) => (
                <tr key={item.id} className="clickable" tabIndex={0} onClick={() => setEditing(item)}
                  onKeyDown={(k) => k.key === "Enter" && k.target === k.currentTarget && setEditing(item)}>
                  {columns.map((c) => <td key={c.label} className={c.className}>{c.render(item)}</td>)}
                  {quickToggle && canWrite && (
                    <td className="adm-res-actions" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => toggle(item)}>
                        {item[quickToggle] ? "Hide" : "Show"}
                      </button>
                    </td>
                  )}
                  {canReorder && (
                    <td className="adm-res-actions" onClick={(e) => e.stopPropagation()}>
                      <span className="adm-res-move">
                        <button type="button" aria-label="Move up" disabled={moving || i === 0} onClick={() => move(i, -1)}>↑</button>
                        <button type="button" aria-label="Move down" disabled={moving || i === data.length - 1} onClick={() => move(i, 1)}>↓</button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {editing && (
        <Editor
          key={editing === "new" ? "new" : editing.id}
          {...props}
          item={editing === "new" ? null : editing}
          canWrite={canWrite}
          onClose={() => setEditing(null)}
          onSaved={(again) => {
            if (!again) setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}

/* ---------------------------------------------------------------- the side panel */

export function toLocalInput(iso: unknown) {
  if (typeof iso !== "string" || !iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initialForm(fields: FieldDef[], item: Item | null, defaults: Form = {}): Form {
  const form: Form = {};
  for (const f of fields) {
    if (f.type === "image" || f.type === "audio" || f.type === "readonly") continue;
    const raw = item ? item[f.name] : defaults[f.name];
    if (f.type === "checkbox") form[f.name] = Boolean(raw ?? defaults[f.name] ?? false);
    else if (f.type === "datetime") form[f.name] = item ? toLocalInput(raw) : String(raw ?? "");
    else form[f.name] = raw === null || raw === undefined ? "" : String(raw);
  }
  return form;
}

function Editor(props: Props & { item: Item | null; canWrite: boolean; onClose: () => void; onSaved: (again?: boolean) => void }) {
  const { item, fields, endpoint, noun, canWrite, tags } = props;
  const toast = useToast();
  const [form, setForm] = useState<Form>(() => initialForm(fields, item, props.defaults));
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [current, setCurrent] = useState<Item | null>(item);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const visible = fields.filter((f) => !f.showIf || f.showIf(form));

  const set = (name: string, value: Value) => setForm((f) => ({ ...f, [name]: value }));
  // After a failed save, bring the first problem into view (the panel may be scrolled)
  const showFirstError = () => requestAnimationFrame(() =>
    document.querySelector(".adm-drawer .adm-field-error, .adm-drawer .adm-error")?.scrollIntoView({ block: "center", behavior: "smooth" }));

  async function save() {
    const missing: Record<string, string> = {};
    for (const f of visible) {
      if (f.required && typeof form[f.name] === "string" && !(form[f.name] as string).trim()) missing[f.name] = f.required;
    }
    setErrors(missing);
    if (Object.keys(missing).length) return showFirstError();

    const payload: Record<string, unknown> = {};
    for (const f of fields) {
      if (f.type === "image" || f.type === "audio" || f.type === "readonly") continue;
      const v = form[f.name];
      if (f.type === "checkbox") payload[f.name] = Boolean(v);
      else if (f.type === "datetime") {
        // Empty: null if the field allows it, otherwise left to the server (e.g. "publish now")
        if (v) payload[f.name] = new Date(v as string).toISOString();
        else if (f.nullable) payload[f.name] = null;
      }
      else if (f.type === "number") payload[f.name] = v === "" ? (f.nullable ? null : 0) : Number(v);
      else if (v === "" && (f.nullable || f.type === "date")) payload[f.name] = null;
      else payload[f.name] = typeof v === "string" ? v.trim() : v;
    }

    setBusy(true);
    setFailure(null);
    try {
      let saved = current
        ? await api<Item>(`${endpoint}/${current.id}`, { method: "PATCH", json: payload })
        : await api<Item>(endpoint, { method: "POST", json: payload });
      for (const [field, file] of Object.entries(files)) {
        if (!file) continue;
        const fd = new FormData();
        fd.append("field", field);
        fd.append("file", file);
        saved = await api<Item>(`${endpoint}/${saved.id}/files`, { method: "POST", form: fd });
      }
      await refreshPublicSite(tags);
      toast(current ? "Saved. The website is up to date." : `${noun.charAt(0).toUpperCase()}${noun.slice(1)} added.`);
      if (!current && props.extra) {
        // Stay open so photos (or other extras) can be added straight away
        setCurrent(saved);
        setFiles({});
        setBusy(false);
        props.onSaved(true);
        return;
      }
      props.onSaved();
    } catch (err) {
      const e = err as ApiError;
      setErrors(e.fields ?? {});
      setFailure(e);
      setBusy(false);
      showFirstError();
    }
  }

  async function remove() {
    if (!current) return;
    try {
      await api(`${endpoint}/${current.id}`, { method: "DELETE" });
      await refreshPublicSite(tags);
      toast("Deleted.");
      props.onSaved();
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  async function removeFile(field: string) {
    if (!current) return;
    try {
      const saved = await api<Item>(`${endpoint}/${current.id}/files?field=${field}`, { method: "DELETE" });
      setCurrent(saved);
      await refreshPublicSite(tags);
      toast("Removed.");
    } catch (err) {
      setFailure(err as ApiError);
    }
  }

  const fieldErrorShown = Object.keys(errors).some((k) => visible.some((f) => f.name === k));
  return (
    <Drawer
      open
      title={current ? (canWrite ? `Edit ${noun}` : noun.charAt(0).toUpperCase() + noun.slice(1)) : `New ${noun}`}
      onClose={props.onClose}
      footer={canWrite ? (
        <>
          {current && props.canDelete !== false && (
            <ConfirmButton label="Delete" confirmLabel={`Yes, delete this ${noun}`} danger onConfirm={remove} />
          )}
          <div className="right">
            <button type="button" className="adm-btn adm-btn-ghost" onClick={props.onClose}>{current && !item ? "Done" : "Cancel"}</button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={save} disabled={busy}>
              {busy ? "Saving…" : current ? "Save changes" : `Add ${noun}`}
            </button>
          </div>
        </>
      ) : (
        <div className="right"><button type="button" className="adm-btn adm-btn-ghost" onClick={props.onClose}>Close</button></div>
      )}
    >
      {props.intro?.(current)}
      {failure && !fieldErrorShown && <ErrorNote error={failure} />}
      <div className={`adm-form${canWrite ? "" : " adm-readonly"}`}>
        {visible.map((f) => (
          <FieldInput key={f.name} def={f} value={form[f.name]} item={current} error={errors[f.name]} disabled={!canWrite}
            onChange={(v) => set(f.name, v)} file={files[f.name] ?? null}
            onFile={(file) => setFiles((all) => ({ ...all, [f.name]: file }))}
            onRemoveFile={current && canWrite ? () => removeFile(f.name) : undefined} />
        ))}
      </div>
      {current && props.extra?.(current, () => props.onSaved(true))}
    </Drawer>
  );
}

export function FieldInput({ def: f, value, item, error, disabled, onChange, file, onFile, onRemoveFile }: {
  def: FieldDef;
  value: Value | undefined;
  item: Item | null;
  error?: string;
  disabled: boolean;
  onChange: (v: Value) => void;
  file: File | null;
  onFile: (f: File | null) => void;
  onRemoveFile?: () => void;
}) {
  const id = `rf-${f.name}`;
  const text = typeof value === "string" ? value : "";
  const hint = f.type === "textarea" && f.max ? <>{f.hint}{f.hint ? " · " : ""}{text.length}/{f.max}</> : f.hint;

  if (f.type === "checkbox") {
    return (
      <label className="adm-switch field full">
        <input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /> {f.label}
        {f.hint && <span className="hint">{f.hint}</span>}
      </label>
    );
  }
  if (f.type === "readonly") {
    const raw = item?.[f.name];
    const shown = f.format ? f.format(raw, item as Item) : raw === null || raw === undefined || raw === "" ? "—" : String(raw);
    return (
      <div className={`field${f.full ? " full" : ""}`}>
        <span className="label">{f.label}</span>
        <div className="adm-res-value">{shown}</div>
      </div>
    );
  }
  if (f.type === "image" || f.type === "audio") {
    const url = item?.[f.urlKey ?? `${f.name}_url`] as string | null | undefined;
    return (
      <Field label={f.label} htmlFor={id} hint={f.hint} error={error} full>
        {url && f.type === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Current picture" className="adm-res-preview" />
        )}
        {url && f.type === "audio" && <audio controls preload="none" src={url} />}
        {!disabled && (
          <input id={id} type="file" accept={f.type === "image" ? "image/jpeg,image/png,image/webp" : "audio/*,.mp3,.m4a"}
            onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        )}
        {file && <span className="hint">“{file.name}” will be uploaded when you save.</span>}
        {url && onRemoveFile && (
          <span><button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={onRemoveFile}>
            Remove {f.type === "image" ? "picture" : "audio"}
          </button></span>
        )}
      </Field>
    );
  }

  let input: React.ReactNode;
  if (f.type === "textarea") {
    input = <textarea id={id} value={text} disabled={disabled} maxLength={f.max} placeholder={f.placeholder}
      rows={f.rows ?? 5} onChange={(e) => onChange(e.target.value)} />;
  } else if (f.type === "select") {
    input = (
      <select id={id} value={text} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {f.nullable && <option value="">None</option>}
        {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else {
    const type = f.type === "datetime" ? "datetime-local" : f.type ?? "text";
    input = <input id={id} type={type} value={text} disabled={disabled} maxLength={f.max} placeholder={f.placeholder}
      inputMode={f.type === "number" ? "numeric" : undefined} min={f.type === "number" ? 0 : undefined}
      onChange={(e) => onChange(e.target.value)} />;
  }
  return <Field label={f.label} htmlFor={id} hint={hint} error={error} full={f.full}>{input}</Field>;
}

/* ---------------------------------------------------------------- small helpers for columns */

/** True when a "publish from" time is still to come (checked when the list is drawn) */
function isScheduled(at: unknown) {
  return typeof at === "string" && new Date(at).getTime() > Date.now();
}

export function Published({ item, field = "is_published" }: { item: Item; field?: string }) {
  if (!item[field]) return <Pill tone="warn">Hidden</Pill>;
  if (isScheduled(item.publish_at)) return <Pill tone="info">Scheduled</Pill>;
  return <Pill tone="ok">Shown</Pill>;
}

export function Thumb({ url }: { url: unknown }) {
  return typeof url === "string" && url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="adm-thumb" src={url} alt="" />
  ) : <span className="adm-thumb adm-thumb-empty" />;
}

export function shortDate(value: unknown) {
  if (typeof value !== "string" || !value) return "—";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function dateTime(value: unknown) {
  if (typeof value !== "string" || !value) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    .format(new Date(value));
}
