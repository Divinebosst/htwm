import type { Metadata } from "next";
import { PrayerForm } from "@/components/forms";
import { LockIcon, PrayerIcon, UsersIcon } from "@/components/icons";
import { PageHero } from "@/components/ui";
import { getSettings } from "@/lib/api";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Prayer request",
  description: "Send a prayer request or ask for pastoral counselling. Our prayer team will stand with you. Requests are kept confidential.",
  path: "/prayer",
});

export default async function PrayerPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHero eyebrow="We are praying with you" title="Send a" accent="prayer request"
        lead="Whatever you are facing, sickness, family trouble, finances or a battle no one else knows about, you do not have to carry it alone." />
      <section className="section-sm">
        <div className="wrap split">
          <div className="split-copy">
            <ul className="assure-list">
              <li><PrayerIcon /><span><strong>Our prayer team prays over every request.</strong> Pastors follow up when you ask them to.</span></li>
              <li><LockIcon /><span><strong>Confidential.</strong> Requests marked private are only read by the pastors and the prayer team. Prayer requests are never published.</span></li>
              <li><UsersIcon /><span><strong>Pastoral counselling.</strong> Choose counselling and a pastor will contact you to arrange a time to talk.</span></li>
            </ul>
            <blockquote className="scripture">
              “Is any sick among you? let him call for the elders of the church; and let them pray over him, anointing him
              with oil in the name of the Lord.”<cite>James 5:14</cite>
            </blockquote>
          </div>
          <PrayerForm whatsapp={settings.whatsapp} phone={settings.phones[0] ?? ""} />
        </div>
      </section>
    </>
  );
}
