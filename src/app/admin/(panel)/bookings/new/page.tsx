import Link from "next/link";
import { PageTitle, Panel } from "@/components/admin/ui";
import { BOOKING_TIMES, TREATMENTS } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { todayInGhana } from "@/lib/server/db";
import { NewBookingForm } from "./new-booking-form";

export default async function NewBookingPage() {
  await requireStaff();
  const groups = new Map<string, { slug: string; name: string }[]>();
  for (const t of TREATMENTS) {
    const list = groups.get(t.categoryTitle) ?? [];
    list.push({ slug: t.slug, name: t.name });
    groups.set(t.categoryTitle, list);
  }
  return (
    <>
      <Link href="/admin/bookings" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All bookings
      </Link>
      <PageTitle title="New booking" subtitle="For walk-ins, phone calls and WhatsApp chats." />
      <Panel className="max-w-[640px]">
        <NewBookingForm
          services={[...groups].map(([group, items]) => ({ group, items }))}
          times={BOOKING_TIMES}
          today={todayInGhana()}
        />
      </Panel>
    </>
  );
}
