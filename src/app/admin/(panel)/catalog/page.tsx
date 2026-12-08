import Image from "@/components/ui/image";
import Link from "next/link";
import { savePriceGroupAction, saveProductAction, saveServiceAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { inputClass, labelClass } from "@/components/admin/styles";
import { LinkButton, PageTitle, Panel, Tabs } from "@/components/admin/ui";
import { PRICE_SECTIONS } from "@/lib/price-sections";
import type { Product } from "@/lib/products";
import { PILLARS, type Treatment } from "@/lib/site";
import { requireStaff } from "@/lib/server/auth";
import { getCatalog } from "@/lib/server/catalog";
import { getDb } from "@/lib/server/db";

type Tab = "products" | "services" | "pricelist";

function Tag({ children, tone = "gold" }: { children: React.ReactNode; tone?: "gold" | "grey" | "green" }) {
  const tones = { gold: "bg-gold/30 text-gold-ink", grey: "bg-zinc-200 text-zinc-700", green: "bg-tint text-forest-deep" };
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tones[tone]}`}>{children}</span>;
}

function ProductTags({ p }: { p: Product }) {
  return (
    <>
      {p.hidden && <Tag tone="grey">Hidden</Tag>}
      {p.custom && <Tag tone="green">Added</Tag>}
      {p.featured && <Tag>Best seller</Tag>}
    </>
  );
}

function ServiceTags({ t }: { t: Treatment }) {
  return (
    <>
      {t.hidden && <Tag tone="grey">Hidden</Tag>}
      {t.custom && <Tag tone="green">Added</Tag>}
    </>
  );
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const staff = await requireStaff();
  const owner = staff.role === "owner";
  const db = getDb()!;
  const requested = (await searchParams).tab;
  const tab: Tab = owner && (requested === "services" || requested === "pricelist") ? requested : "products";
  const catalog = await getCatalog();

  const priceRows = await db.prepare("SELECT item_key, price FROM price_list_settings").all<{ item_key: string; price: string }>();
  const priceOverrides = new Map(priceRows.results.map((r) => [r.item_key, r.price]));

  return (
    <>
      <PageTitle
        title={owner ? "Products, services & prices" : "Stock"}
        subtitle={
          owner
            ? "Everything here shows on the website straight away. Online checkout always charges these prices."
            : "Mark products in or out of stock. Only the owner can change prices."
        }
        action={
          owner && tab === "products" ? (
            <LinkButton href="/admin/catalog/products/new">+ Add Product</LinkButton>
          ) : owner && tab === "services" ? (
            <LinkButton href="/admin/catalog/services/new">+ Add Service</LinkButton>
          ) : undefined
        }
      />
      {owner && (
        <Tabs
          items={[
            { href: "/admin/catalog", label: "Products", count: catalog.allProducts.length, active: tab === "products" },
            { href: "/admin/catalog?tab=services", label: "Services & deposits", count: catalog.allTreatments.length, active: tab === "services" },
            { href: "/admin/catalog?tab=pricelist", label: "Price list", active: tab === "pricelist" },
          ]}
        />
      )}

      {tab === "products" && (
        <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          {catalog.allProducts.map((p) => (
            <Panel key={p.slug} className={p.hidden ? "opacity-75" : ""}>
              <div className="flex gap-4">
                <Image src={p.image} alt="" width={84} height={84} className="size-[84px] shrink-0 rounded-lg bg-mist object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-sans text-[16px] font-bold leading-snug text-ink">{p.name}</h2>
                    <ProductTags p={p} />
                  </div>
                  <p className="mt-1 text-[13px] text-ink/70">
                    {p.price === undefined ? "No online price: WhatsApp orders only" : `GHS ${p.price.toFixed(2)} · Buy Now on`}
                    {p.inStock === false && " · out of stock"}
                  </p>
                  {owner && (
                    <Link href={`/admin/catalog/products/${p.slug}`} className="mt-1 inline-block text-[13px] font-bold text-forest hover:underline">
                      Edit details &amp; photo →
                    </Link>
                  )}
                </div>
              </div>
              <ActionForm action={saveProductAction} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="slug" value={p.slug} />
                {owner && (
                  <div>
                    <label htmlFor={`price-${p.slug}`} className={labelClass}>
                      Online price (GHS)
                    </label>
                    <input
                      id={`price-${p.slug}`}
                      name="price"
                      inputMode="decimal"
                      placeholder="WhatsApp only"
                      defaultValue={p.price === undefined ? "" : p.price.toFixed(2)}
                      className={`${inputClass} w-[150px]`}
                    />
                  </div>
                )}
                <label className="flex min-h-11 items-center gap-2 text-[15px] font-semibold">
                  <input type="checkbox" name="inStock" defaultChecked={p.inStock !== false} className="size-5 accent-forest" />
                  In stock
                </label>
                <SubmitButton>Save</SubmitButton>
              </ActionForm>
            </Panel>
          ))}
        </div>
      )}

      {tab === "services" && (
        <div className="space-y-5">
          <p className="text-[14px] text-ink/75">
            Quick-edit the price and online deposit here, or open a service to change its name, description, what&apos;s
            included, photo, or to hide it.
          </p>
          {PILLARS.map((pillar) => {
            const list = catalog.allTreatments.filter((t) => t.category === pillar.id);
            return (
              <Panel
                key={pillar.id}
                title={pillar.title}
                action={
                  <Link href={`/admin/catalog/services/new?category=${pillar.id}`} className="text-[13px] font-bold text-forest hover:underline">
                    + Add to {pillar.title.split(" ")[0]}
                  </Link>
                }
              >
                <ul className="divide-y divide-line">
                  {list.map((t) => (
                    <li key={t.slug} className={`py-4 ${t.hidden ? "opacity-75" : ""}`}>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Link href={`/admin/catalog/services/${t.slug}`} className="font-bold hover:text-forest hover:underline">
                          {t.name}
                        </Link>
                        <ServiceTags t={t} />
                        <Link href={`/admin/catalog/services/${t.slug}`} className="ml-auto text-[13px] font-bold text-forest hover:underline">
                          Edit details →
                        </Link>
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
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}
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
