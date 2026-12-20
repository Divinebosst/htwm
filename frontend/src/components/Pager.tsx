import Link from "next/link";

/** Previous / next page links that keep the current filters. */
export default function Pager({ page, pages, path, params }: { page: number; pages: number; path: string; params: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const p = new URLSearchParams(params);
    if (n > 1) p.set("page", String(n));
    else p.delete("page");
    return `${path}${p.size ? `?${p}` : ""}`;
  };
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1 ? <Link className="btn btn-ghost btn-sm" href={href(page - 1)}>Newer</Link> : <span />}
      <span className="pager-info">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn btn-ghost btn-sm" href={href(page + 1)}>Older</Link> : <span />}
    </nav>
  );
}
