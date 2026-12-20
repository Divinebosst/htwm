import type { Metadata } from "next";
import Link from "next/link";
import BranchFinder from "@/components/BranchFinder";
import { EmptyState, PageHero } from "@/components/ui";
import { getBranches } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Branches",
  description: "Find a Heal The World Ministries International branch near you: addresses, service times, pastors and directions.",
  path: "/branches",
});

export default async function BranchesPage() {
  const branches = await getBranches();
  return (
    <>
      <PageHero eyebrow="Find a church" title="Our" accent="branches" lead="Find a branch near you for service times, directions and contact details." />
      <section className="section-sm">
        <div className="wrap">
          {branches.length ? <BranchFinder branches={branches} /> : (
            <EmptyState title="Branch details coming soon" action={<Link className="btn btn-primary" href="/visit">Plan a visit to Omega Family Church</Link>}>
              Our branch directory is being prepared. Contact the church office to find the branch nearest you.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
