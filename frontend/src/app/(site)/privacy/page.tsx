import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Paragraphs } from "@/components/ui";
import { getSiteContent } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy notice",
  description: "How Heal The World Ministries International uses information collected through this website.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const { legal } = await getSiteContent();
  return (
    <>
      <PageHero eyebrow="Your information" title="Privacy" accent="notice" />
      <section className="section-sm">
        <div className="wrap narrow">
          {legal.privacy.length ? <Paragraphs items={legal.privacy} /> : <p>This page is being prepared.</p>}
          <p className="muted legal-contact">Questions? <Link href="/contact">Contact the church office</Link>.</p>
        </div>
      </section>
    </>
  );
}
