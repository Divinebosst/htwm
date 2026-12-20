import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import SiteHeader from "@/components/SiteHeader";
import { SiteFooter, TopBar } from "@/components/SiteChrome";
import { getSettings } from "@/lib/api";

/* Header and footer for the public website (the /admin area has its own layout). */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSettings();
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <TopBar />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <FloatingWhatsApp number={settings.whatsapp} />
    </>
  );
}
