import Link from "next/link";
import { PageTitle, Panel } from "@/components/admin/ui";
import { PILLARS } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { NewServiceForm } from "./new-service-form";

export default async function NewServicePage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireStaff("owner");
  const { category } = await searchParams;
  return (
    <>
      <Link href="/admin/catalog?tab=services" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All services
      </Link>
      <PageTitle title="Add a service" subtitle="It stays hidden until you have added the details and a photo." />
      <Panel className="max-w-[640px]">
        <NewServiceForm categories={PILLARS.map((p) => ({ id: p.id, title: p.title }))} defaultCategory={category} />
      </Panel>
    </>
  );
}
