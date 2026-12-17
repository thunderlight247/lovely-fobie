import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { getCatalog } from "@/lib/server/catalog";
import { BUSINESS } from "@/lib/site";
import { whatsappHref, type ContactSettings } from "@/lib/site-settings";
import { LEGAL_LINKS, LEGAL_UPDATED } from "@/lib/legal";
import { MAIN_HOME_PATH } from "@/lib/paths";

export { LEGAL_LINKS, LEGAL_UPDATED };

/** Shared layout for the legal pages: readable column, contents, contact box. */
export async function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: (contact: ContactSettings) => ReactNode;
}) {
  const { contact } = (await getCatalog()).settings;
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: MAIN_HOME_PATH }, { label: title }]} title={title}>
        {intro}
      </PageHeader>
      <article className="legal mx-auto max-w-[760px] px-6 pb-16 pt-4 text-[16px] leading-relaxed text-ink/85 lg:px-0">
        <p className="text-[14px] text-ink/60">Last updated: {LEGAL_UPDATED}</p>
        {children(contact)}
        <section className="mt-10 rounded-lg border border-line bg-mist p-5">
          <h2 className="!mt-0">Contact us</h2>
          <p>
            {BUSINESS.name}, {contact.address}
            <br />
            Phone: <a href={`tel:${contact.phoneDisplay.replace(/[^\d+]/g, "")}`}>{contact.phoneDisplay}</a> ·{" "}
            <a href={whatsappHref(contact, "Hello Lovely Fobie, I have a question about your policies.")} target="_blank" rel="noopener noreferrer">
              WhatsApp us
            </a>
          </p>
        </section>
        <nav aria-label="Policies" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="font-semibold text-forest hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
      </article>
    </>
  );
}
