"use client";

import { usePathname } from "next/navigation";
import { whatsappChat } from "@/lib/format";
import { WhatsAppIcon } from "./icons";

// Not on pages where it could sit over payment buttons
const HIDDEN_ON = ["/give", "/store/checkout", "/store/cart"];

/** A small WhatsApp button in the corner of every page. */
export default function FloatingWhatsApp({ number }: { number: string }) {
  const pathname = usePathname();
  if (!number || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;
  return (
    <a className="wa-float" href={whatsappChat(number, "Hello, I found you on the website.")} target="_blank"
      rel="noopener" aria-label="Chat with us on WhatsApp">
      <WhatsAppIcon />
      <span className="wa-float-label">Chat with us</span>
    </a>
  );
}
