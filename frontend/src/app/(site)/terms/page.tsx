import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Paragraphs } from "@/components/ui";
import { getSiteContent } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description: "Terms for using this website, giving online and the church store.",
  path: "/terms",
});

export default async function TermsPage() {
  const { legal } = await getSiteContent();
  return (
    <>
      <PageHero eyebrow="Using this website" title="Terms" accent="of use" />
      <section className="section-sm">
        <div className="wrap narrow">
          {legal.terms.length ? <Paragraphs items={legal.terms} /> : <p>This page is being prepared.</p>}
          <p className="muted legal-contact">Questions? <Link href="/contact">Contact the church office</Link>.</p>
        </div>
      </section>
    </>
  );
}
