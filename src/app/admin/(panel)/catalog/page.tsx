import Image from "@/components/ui/image";
import Link from "next/link";
import {
  resetCatalogItemAction,
  savePriceGroupAction,
  saveProductAction,
  saveServiceAction,
} from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import { PageTitle, Panel, Tabs } from "@/components/admin/ui";
import { PRODUCTS } from "@/lib/products";
import { PRICE_SECTIONS } from "@/lib/price-sections";
import { TREATMENTS } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";

type Tab = "products" | "services" | "pricelist";

function Changed() {
  return <span className="rounded-full bg-gold/30 px-2 py-0.5 text-[11px] font-bold text-gold-ink">Changed</span>;
}

function ResetButton({ slug, kind }: { slug: string; kind: "product" | "service" }) {
  return (
    <form action={resetCatalogItemAction}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="kind" value={kind} />
      <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[13px]">
        Reset to original
      </SubmitButton>
    </form>
  );
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const staff = await requireStaff();
  const owner = staff.role === "owner";
  const db = getDb()!;
  const requested = (await searchParams).tab;
  const tab: Tab = owner && (requested === "services" || requested === "pricelist") ? requested : "products";
  const catalog = await getCatalog();

  const [productRows, serviceRows, priceRows] = await db.batch([
    db.prepare("SELECT slug FROM product_settings"),
    db.prepare("SELECT slug FROM service_settings"),
    db.prepare("SELECT item_key, price FROM price_list_settings"),
  ]);
  const changedProducts = new Set((productRows.results as { slug: string }[]).map((r) => r.slug));
  const changedServices = new Set((serviceRows.results as { slug: string }[]).map((r) => r.slug));
  const priceOverrides = new Map((priceRows.results as { item_key: string; price: string }[]).map((r) => [r.item_key, r.price]));

  return (
    <>
      <PageTitle
        title={owner ? "Prices & stock" : "Stock"}
        subtitle={
          owner
            ? (
                <>
                  Changes show on the website straight away. Online checkout always charges these prices. To change a
                  product or service photo, use{" "}
                  <Link href="/admin/images?group=products" className="font-bold text-forest hover:underline">
                    Photos
                  </Link>
                  .
                </>
              )
            : "Mark products in or out of stock. Only the owner can change prices."
        }
      />
      {owner && (
        <Tabs
          items={[
            { href: "/admin/catalog", label: "Products", active: tab === "products" },
            { href: "/admin/catalog?tab=services", label: "Services & deposits", active: tab === "services" },
            { href: "/admin/catalog?tab=pricelist", label: "Price list", active: tab === "pricelist" },
          ]}
        />
      )}

      {tab === "products" && (
        <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          {catalog.products.map((p) => {
            const original = PRODUCTS.find((d) => d.slug === p.slug)!;
            return (
              <Panel key={p.slug}>
                <div className="flex gap-4">
                  <Image src={p.image} alt="" width={84} height={84} className="size-[84px] shrink-0 rounded-lg bg-mist object-contain" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-sans text-[16px] font-bold leading-snug text-ink">{p.name}</h2>
                      {changedProducts.has(p.slug) && <Changed />}
                    </div>
                    <p className="mt-1 text-[13px] text-ink/70">
                      {p.price === undefined ? "No online price: WhatsApp orders only" : `GHS ${p.price.toFixed(2)} · Buy Now on`}
                      {p.inStock === false && " · out of stock"}
                    </p>
                  </div>
                </div>
                <ActionForm action={saveProductAction} className="mt-4 space-y-3">
                  <input type="hidden" name="slug" value={p.slug} />
                  {owner && (
                    <>
                      <div>
                        <label htmlFor={`price-${p.slug}`} className={labelClass}>
                          Online price (GHS) <span className="font-normal text-ink/60">· empty = WhatsApp only</span>
                        </label>
                        <input
                          id={`price-${p.slug}`}
                          name="price"
                          inputMode="decimal"
                          placeholder="e.g. 120"
                          defaultValue={p.price === undefined ? "" : p.price.toFixed(2)}
                          className={`${inputClass} max-w-[200px]`}
                        />
                      </div>
                      <div>
                        <label htmlFor={`desc-${p.slug}`} className={labelClass}>
                          Description
                        </label>
                        <textarea
                          id={`desc-${p.slug}`}
                          name="description"
                          rows={3}
                          maxLength={400}
                          defaultValue={p.description}
                          className={inputClass}
                        />
                      </div>
                    </>
                  )}
                  <label className="flex items-center gap-2 text-[15px] font-semibold">
                    <input type="checkbox" name="inStock" defaultChecked={p.inStock !== false} className="size-5 accent-forest" />
                    In stock
                  </label>
                  <SubmitButton>Save</SubmitButton>
                </ActionForm>
                {owner && changedProducts.has(p.slug) && (
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-[12px] text-ink/60">
                    <span>Original: {original.price === undefined ? "no online price" : `GHS ${original.price.toFixed(2)}`}</span>
                    <ResetButton slug={p.slug} kind="product" />
                  </div>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {tab === "services" && (
        <div className="space-y-5">
          <p className="text-[14px] text-ink/75">
            The price text appears on each service page. The deposit is what clients pay online to secure a booking.
          </p>
          {catalog.pillars.map((pillar) => (
            <Panel key={pillar.id} title={pillar.title}>
              <ul className="divide-y divide-line">
                {pillar.treatments.map((t) => {
                  const original = TREATMENTS.find((d) => d.slug === t.slug)!;
                  return (
                    <li key={t.slug} className="py-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Link href={`/services/${t.category}/${t.slug}`} target="_blank" className="font-bold hover:text-forest hover:underline">
                          {t.name}
                        </Link>
                        {changedServices.has(t.slug) && <Changed />}
                      </div>
                      <ActionForm action={saveServiceAction} className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end">
                        <input type="hidden" name="slug" value={t.slug} />
                        <div>
                          <label htmlFor={`pg-${t.slug}`} className={labelClass}>
                            Price shown
                          </label>
                          <input id={`pg-${t.slug}`} name="priceGuide" maxLength={120} defaultValue={t.priceGuide} className={inputClass} />
                        </div>
                        <div>
                          <label htmlFor={`dep-${t.slug}`} className={labelClass}>
                            Deposit (GHS)
                          </label>
                          <input
                            id={`dep-${t.slug}`}
                            name="deposit"
                            type="number"
                            min={1}
                            max={5000}
                            step={1}
                            defaultValue={t.depositAmount}
                            className={inputClass}
                          />
                        </div>
                        <SubmitButton>Save</SubmitButton>
                      </ActionForm>
                      {changedServices.has(t.slug) && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-[12px] text-ink/60">
                          <span>
                            Original: {original.priceGuide} · deposit GHS {original.depositAmount}
                          </span>
                          <ResetButton slug={t.slug} kind="service" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      )}

      {tab === "pricelist" && (
        <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
          {PRICE_SECTIONS.map((section) => (
            <Panel key={section.id} title={section.title}>
              <p className="-mt-1 mb-3 text-[12px] text-ink/55">Shown on: {section.shownOn}</p>
              <ActionForm action={savePriceGroupAction} className="space-y-2">
                <input type="hidden" name="group" value={section.id} />
                {section.lines.map((line) => {
                  const current = priceOverrides.get(line.key);
                  return (
                    <div key={line.key} className="grid grid-cols-[1fr_140px] items-center gap-3">
                      <label htmlFor={`pl-${line.key}`} className="text-[14px] leading-snug">
                        {line.label}
                        {current !== undefined && <span className="block text-[11px] text-ink/55">was {line.price}</span>}
                      </label>
                      <input
                        id={`pl-${line.key}`}
                        name={`price:${line.key}`}
                        maxLength={40}
                        defaultValue={current ?? line.price}
                        className={`${inputClass} py-2`}
                      />
                    </div>
                  );
                })}
                <div className="pt-2">
                  <SubmitButton>Save {section.title}</SubmitButton>
                </div>
              </ActionForm>
              <p className="mt-3 text-[12px] text-ink/55">Type the original price back in to undo a change.</p>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
