import Link from "next/link";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/auth";
import { NewProductForm } from "./new-product-form";

export default async function NewProductPage() {
  await requireStaff("owner");
  return (
    <>
      <Link href="/admin/catalog" className="mb-3 inline-block text-[14px] font-bold text-forest hover:underline">
        ← All products
      </Link>
      <PageTitle title="Add a product" subtitle="It appears in the shop straight away. You can add a photo on the next screen." />
      <Panel className="max-w-[640px]">
        <NewProductForm />
      </Panel>
    </>
  );
}
