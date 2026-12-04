import { WHATSAPP_URL } from "@/lib/site";
import { WhatsAppIcon } from "@/components/ui/icons";

/** Floating dark "chat" pill, bottom-right. */
export function WhatsAppFab() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-2xl bg-[#3b3b4f] px-4 py-3 text-[15px] text-white shadow-lg transition-colors hover:bg-plum"
    >
      <WhatsAppIcon />
      <span>Chat</span>
    </a>
  );
}
