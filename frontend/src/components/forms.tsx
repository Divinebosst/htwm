"use client";

import { useRef, useState } from "react";
import { telHref, whatsappUrl } from "@/lib/format";
import { CheckIcon, LockIcon } from "./icons";

/*
  Forms that send something to the church: prayer requests, testimonies and
  enquiries. Each has a hidden "website" field that people never see (bots
  fill it in and are refused), clear messages next to the fields, and a
  confirmation once it has been received.
*/

type FieldErrors = Record<string, string>;
type State = { kind: "idle" | "sending" | "sent" } | { kind: "error"; message: string; fields: FieldErrors };

async function send(url: string, body: Record<string, unknown>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  const fields: FieldErrors = {};
  for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
    if (k !== "detail") fields[k] = Array.isArray(v) ? String(v[0]) : String(v);
  }
  const message = res.status === 429
    ? "You've sent a few of these already. Please wait a little and try again."
    : typeof (data as { detail?: unknown }).detail === "string"
      ? String((data as { detail: string }).detail)
      : Object.keys(fields).length ? "Please check the highlighted fields." : "Something went wrong. Please try again.";
  return { message, fields };
}

function Honeypot({ id }: { id: string }) {
  return (
    <div className="sr-only" aria-hidden="true">
      <label htmlFor={`${id}-website`}>Leave this empty</label>
      <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <span className="field-error" id={`${id}-error`}>{error}</span> : null;
}

function Done({ title, children, onAgain, again }: { title: string; children: React.ReactNode; onAgain: () => void; again: string }) {
  return (
    <div className="form-done" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
      <span className="form-done-icon"><CheckIcon /></span>
      <h3>{title}</h3>
      <p>{children}</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onAgain}>{again}</button>
    </div>
  );
}

/* ---------------------------------------------------------------- prayer */

const KINDS = [
  { value: "prayer", label: "Prayer request" },
  { value: "counselling", label: "Pastoral counselling" },
];

export function PrayerForm({ whatsapp, phone, initialKind = "prayer" }: { whatsapp: string; phone: string; initialKind?: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [anonymous, setAnonymous] = useState(false);
  const [kind, setKind] = useState(initialKind);
  const formRef = useRef<HTMLFormElement>(null);
  const fields = state.kind === "error" ? state.fields : {};

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = {
      name: anonymous ? "" : String(data.get("name") || "").trim(),
      contact: String(data.get("contact") || "").trim(),
      kind,
      message: String(data.get("message") || "").trim(),
      is_private: data.get("is_private") === "on",
      website: String(data.get("website") || ""),
    };
    const problems: FieldErrors = {};
    if (body.message.length < 5) problems.message = "Please write your request (a few words is enough).";
    if (kind === "counselling" && !body.contact) problems.contact = "Add a phone number or email so a pastor can contact you.";
    if (Object.keys(problems).length) {
      setState({ kind: "error", message: "Please check the highlighted fields.", fields: problems });
      return;
    }
    setState({ kind: "sending" });
    try {
      const failed = await send("/api/prayer-requests", body);
      if (failed) return setState({ kind: "error", ...failed });
      formRef.current?.reset();
      setState({ kind: "sent" });
    } catch {
      const label = KINDS.find((k) => k.value === kind)?.label ?? "Prayer request";
      const text = [`${label} from the website`, body.name && `Name: ${body.name}`, body.contact && `Contact: ${body.contact}`,
        body.is_private && "Please keep this private.", "", body.message].filter((l) => l !== false && l !== undefined).join("\n");
      setState({
        kind: "error",
        fields: {},
        message: `We couldn't reach the server. You can send this on WhatsApp instead: ${whatsappUrl(whatsapp, text)}`,
      });
    }
  }

  if (state.kind === "sent") {
    return (
      <Done title="Thank you. We have received it." again="Send another request" onAgain={() => setState({ kind: "idle" })}>
        {kind === "counselling"
          ? "A pastor will contact you to arrange a time to talk. "
          : "The prayer team will be standing with you in prayer. "}
        If it is urgent, call or WhatsApp {phone ? <a href={telHref(phone)}>{phone}</a> : "the church office"}.
      </Done>
    );
  }

  return (
    <form className="card form-card" onSubmit={onSubmit} noValidate ref={formRef} aria-describedby="pf-privacy">
      <div className="form-grid">
        <fieldset className="field full kind-choice">
          <legend>What would you like to send?</legend>
          <div className="seg">
            {KINDS.map((k) => (
              <label key={k.value} className="seg-opt">
                <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} />
                <span>{k.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="pf-name">Your name {anonymous && <span className="hint">(not needed)</span>}</label>
          <input id="pf-name" name="name" type="text" autoComplete="name" disabled={anonymous} maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="pf-contact">Phone or email {kind !== "counselling" && <span className="hint">(optional)</span>}</label>
          <input id="pf-contact" name="contact" type="text" autoComplete="tel" maxLength={120}
            aria-invalid={!!fields.contact} aria-describedby={fields.contact ? "pf-contact-error" : undefined} />
          <FieldError id="pf-contact" error={fields.contact} />
        </div>
        <div className="field full">
          <label htmlFor="pf-message">{kind === "counselling" ? "What would you like to talk about?" : "How can we pray for you?"}</label>
          <textarea id="pf-message" name="message" maxLength={5000} rows={6} placeholder="Share as much or as little as you like."
            aria-invalid={!!fields.message} aria-describedby={fields.message ? "pf-message-error" : undefined} />
          <FieldError id="pf-message" error={fields.message} />
        </div>
        <Honeypot id="pf" />
        <label className="check field full">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          <span>Send without my name</span>
        </label>
        <label className="check field full">
          <input name="is_private" type="checkbox" defaultChecked />
          <span>Keep this confidential. Only the pastors and prayer team will read it.</span>
        </label>
        {state.kind === "error" && <FormMessage message={state.message} />}
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Sending…" : kind === "counselling" ? "Request counselling" : "Send request"}
          </button>
        </div>
        <p className="form-privacy full" id="pf-privacy">
          <LockIcon /> Prayer requests are never published. We use your details only to pray and, if you ask, to follow up.
        </p>
      </div>
    </form>
  );
}

function FormMessage({ message }: { message: string }) {
  const link = message.match(/https:\/\/wa\.me\/\S+/)?.[0];
  return (
    <div className="form-status error full" role="alert">
      {link ? (
        <>We couldn&apos;t reach the server just now. <a href={link} target="_blank" rel="noopener">Send it on WhatsApp instead</a>.</>
      ) : message}
    </div>
  );
}

/* ---------------------------------------------------------------- testimony */

export function TestimonyForm() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [anonymous, setAnonymous] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fields = state.kind === "error" ? state.fields : {};

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = {
      name: String(data.get("name") || "").trim(),
      contact: String(data.get("contact") || "").trim(),
      is_anonymous: anonymous,
      title: String(data.get("title") || "").trim(),
      body: String(data.get("body") || "").trim(),
      video_url: String(data.get("video_url") || "").trim(),
      consent: data.get("consent") === "on",
      website: String(data.get("website") || ""),
    };
    const problems: FieldErrors = {};
    if (!anonymous && !body.name) problems.name = "Add your name, or choose to share anonymously.";
    if (body.body.length < 20) problems.body = "Please tell us a little more (at least 20 letters).";
    if (!body.consent) problems.consent = "Please tick this so we may share your testimony.";
    if (Object.keys(problems).length) return setState({ kind: "error", message: "Please check the highlighted fields.", fields: problems });
    setState({ kind: "sending" });
    try {
      const failed = await send("/api/content/testimonies", body);
      if (failed) return setState({ kind: "error", ...failed });
      formRef.current?.reset();
      setState({ kind: "sent" });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Please check your connection and try again.", fields: {} });
    }
  }

  if (state.kind === "sent") {
    return (
      <Done title="Thank you for sharing!" again="Share another testimony" onAgain={() => setState({ kind: "idle" })}>
        Our team will read your testimony before it appears on the website. We may contact you if we have a question.
      </Done>
    );
  }

  return (
    <form className="card form-card" onSubmit={onSubmit} noValidate ref={formRef}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="tf-name">Your name</label>
          <input id="tf-name" name="name" autoComplete="name" disabled={anonymous} maxLength={120}
            aria-invalid={!!fields.name} aria-describedby={fields.name ? "tf-name-error" : undefined} />
          <FieldError id="tf-name" error={fields.name} />
        </div>
        <div className="field">
          <label htmlFor="tf-contact">Phone or email <span className="hint">(private)</span></label>
          <input id="tf-contact" name="contact" autoComplete="email" maxLength={120} />
        </div>
        <div className="field full">
          <label htmlFor="tf-title">A short title <span className="hint">(optional)</span></label>
          <input id="tf-title" name="title" maxLength={140} placeholder="e.g. Healed after the crusade" />
        </div>
        <div className="field full">
          <label htmlFor="tf-body">Your testimony</label>
          <textarea id="tf-body" name="body" rows={7} maxLength={4000}
            aria-invalid={!!fields.body} aria-describedby={fields.body ? "tf-body-error" : undefined} />
          <FieldError id="tf-body" error={fields.body} />
        </div>
        <div className="field full">
          <label htmlFor="tf-video">Video link <span className="hint">(optional, YouTube)</span></label>
          <input id="tf-video" name="video_url" type="url" inputMode="url" placeholder="https://youtu.be/…" />
          <FieldError id="tf-video" error={fields.video_url} />
        </div>
        <Honeypot id="tf" />
        <label className="check field full">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          <span>Show it anonymously (as “A church member”)</span>
        </label>
        <label className={`check field full${fields.consent ? " is-invalid" : ""}`}>
          <input name="consent" type="checkbox" />
          <span>I agree to my testimony being published on the church website. My phone number and email will not be shown.</span>
        </label>
        <FieldError id="tf-consent" error={fields.consent} />
        {state.kind === "error" && <FormMessage message={state.message} />}
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Sending…" : "Send my testimony"}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ---------------------------------------------------------------- enquiries */

export function EnquiryForm({ kind, ministry, branch, title, submitLabel = "Send", askDate = false, intro }: {
  kind: "visit" | "ministry" | "branch" | "general";
  ministry?: string;
  branch?: string;
  title?: string;
  submitLabel?: string;
  askDate?: boolean;
  intro?: string;
}) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const fields = state.kind === "error" ? state.fields : {};
  const id = `eq-${kind}`;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {
      kind,
      ministry: ministry || null,
      branch: branch || null,
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      email: String(data.get("email") || "").trim(),
      message: String(data.get("message") || "").trim(),
      website: String(data.get("website") || ""),
    };
    if (askDate && data.get("visit_date")) body.visit_date = String(data.get("visit_date"));
    const problems: FieldErrors = {};
    if (!String(body.name)) problems.name = "Please add your name.";
    if (!body.phone && !body.email) problems.phone = "Add a phone number or email so we can reply.";
    if (body.email && !/^\S+@\S+\.\S+$/.test(String(body.email))) problems.email = "Check your email address.";
    if (Object.keys(problems).length) return setState({ kind: "error", message: "Please check the highlighted fields.", fields: problems });
    setState({ kind: "sending" });
    try {
      const failed = await send("/api/content/enquiries", body);
      if (failed) return setState({ kind: "error", ...failed });
      formRef.current?.reset();
      setState({ kind: "sent" });
    } catch {
      setState({ kind: "error", message: "We couldn't reach the server. Please check your connection and try again.", fields: {} });
    }
  }

  if (state.kind === "sent") {
    return (
      <Done title="Thank you, we'll be in touch" again="Send another message" onAgain={() => setState({ kind: "idle" })}>
        {kind === "visit" ? "We look forward to welcoming you. Someone from the church will contact you before your visit." : "Someone from the church will reply soon."}
      </Done>
    );
  }

  return (
    <form className="card form-card" onSubmit={onSubmit} noValidate ref={formRef}>
      {title && <h3 className="form-title">{title}</h3>}
      {intro && <p className="form-intro">{intro}</p>}
      <div className="form-grid">
        <div className="field full">
          <label htmlFor={`${id}-name`}>Your name</label>
          <input id={`${id}-name`} name="name" autoComplete="name" maxLength={120}
            aria-invalid={!!fields.name} aria-describedby={fields.name ? `${id}-name-error` : undefined} />
          <FieldError id={`${id}-name`} error={fields.name} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-phone`}>Phone or WhatsApp</label>
          <input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30}
            aria-invalid={!!fields.phone} aria-describedby={fields.phone ? `${id}-phone-error` : undefined} />
          <FieldError id={`${id}-phone`} error={fields.phone} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-email`}>Email <span className="hint">(optional)</span></label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" maxLength={254}
            aria-invalid={!!fields.email} aria-describedby={fields.email ? `${id}-email-error` : undefined} />
          <FieldError id={`${id}-email`} error={fields.email} />
        </div>
        {askDate && (
          <div className="field full">
            <label htmlFor={`${id}-date`}>When are you planning to come? <span className="hint">(optional)</span></label>
            <input id={`${id}-date`} name="visit_date" type="date" />
          </div>
        )}
        <div className="field full">
          <label htmlFor={`${id}-message`}>Message <span className="hint">(optional)</span></label>
          <textarea id={`${id}-message`} name="message" rows={4} maxLength={3000} />
        </div>
        <Honeypot id={id} />
        {state.kind === "error" && <FormMessage message={state.message} />}
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={state.kind === "sending"}>
            {state.kind === "sending" ? "Sending…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
