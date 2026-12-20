"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import logo from "@/assets/logo.png";
import type { Branch } from "@/lib/api";
import { PinIcon, SearchIcon } from "./icons";

/** Search branches by name, city, country or address, and narrow by country. */
export default function BranchFinder({ branches }: { branches: Branch[] }) {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const countries = useMemo(() => [...new Set(branches.map((b) => b.country))].sort(), [branches]);
  const term = q.trim().toLowerCase();
  const shown = branches.filter((b) =>
    (!country || b.country === country)
    && (!term || [b.name, b.city, b.country, b.address].some((v) => v.toLowerCase().includes(term))));

  return (
    <>
      <div className="filter-bar" role="search">
        <label className="filter-search">
          <span className="sr-only">Search branches</span>
          <SearchIcon />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by city, country or name" />
        </label>
        {countries.length > 1 && (
          <label className="filter-select">
            <span className="sr-only">Country</span>
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">All countries</option>
              {countries.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        )}
      </div>
      <p className="result-count" role="status">{shown.length} {shown.length === 1 ? "branch" : "branches"}</p>
      <ul className="card-grid">
        {shown.map((b) => (
          <li key={b.slug}>
            <Link className="media-card" href={`/branches/${b.slug}`}>
              <span className="media-card-img">
                {b.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.photo_url} alt="" loading="lazy" decoding="async" />
                ) : <span className="media-card-mark"><Image src={logo} alt="" width={64} /></span>}
                <span className="media-card-tag">{b.country}</span>
              </span>
              <span className="media-card-body">
                <span className="eyebrow"><PinIcon className="inline-icon" /> {b.city}</span>
                <strong>{b.name}</strong>
                {b.pastor_name && <span>Pastor: {b.pastor_name}</span>}
                {b.service_times[0] && <span className="media-card-meta">{b.service_times[0]}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
