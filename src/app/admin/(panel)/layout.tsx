import Image from "@/components/ui/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileNav, SideNav, type NavItem } from "@/components/admin/admin-nav";
import { ROLE_LABELS, requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { signOutAction } from "../actions";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const db = getDb();
  if (!db) redirect("/admin/login");
  const staff = await requireStaff();
  if (staff.mustChangePassword) redirect("/admin/welcome");

  const newCount = await db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'new'").first<{ n: number }>();
  const waitingCount = await db.prepare("SELECT COUNT(*) AS n FROM waitlist WHERE status = 'waiting'").first<{ n: number }>();
  const items: NavItem[] = [
    { href: "/admin", label: "Today", icon: "home" },
    { href: "/admin/bookings", label: "Bookings", icon: "calendar", count: newCount?.n ?? 0 },
    { href: "/admin/payments", label: "Payments", icon: "cash" },
    { href: "/admin/clients", label: "Clients", icon: "people", desktopOnly: true },
    { href: "/admin/waitlist", label: "Waiting list", icon: "clock", count: waitingCount?.n ?? 0, desktopOnly: true },
    { href: "/admin/catalog", label: staff.role === "owner" ? "Prices" : "Stock", icon: "tag" },
    { href: "/admin/guides", label: "Guides", icon: "book", desktopOnly: staff.role === "owner" },
    ...(staff.role === "owner"
      ? ([
          { href: "/admin/images", label: "Photos", icon: "photo" },
          { href: "/admin/gallery", label: "Gallery", icon: "photo" },
          { href: "/admin/videos", label: "Videos", icon: "video" },
          { href: "/admin/reviews", label: "Reviews", icon: "star", desktopOnly: true },
          { href: "/admin/content", label: "Site content", icon: "home", desktopOnly: true },
          { href: "/admin/activity", label: "Activity", icon: "page", desktopOnly: true },
          { href: "/admin/team", label: "Team", icon: "team", desktopOnly: true },
        ] as NavItem[])
      : []),
    { href: "/admin/account", label: "Account", icon: "user" },
  ];

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[250px_1fr]">
      <aside className="hidden border-r border-line bg-white lg:flex lg:flex-col lg:gap-6 lg:p-5">
        <Link href="/admin" className="flex items-center gap-3">
          <Image src="/images/lf/logo-mark.png" alt="" width={40} height={40} className="size-10 rounded-full" />
          <span>
            <span className="block text-[12px] font-bold uppercase tracking-[0.12em] text-forest">Lovely Fobie</span>
            <span className="block text-[13px] text-ink/70">Studio Desk</span>
          </span>
        </Link>
        <SideNav items={items} />
        <div className="mt-auto border-t border-line pt-4 text-[13px]">
          <p className="font-bold">{staff.name}</p>
          <p className="text-ink/65">{ROLE_LABELS[staff.role]}</p>
          <div className="mt-3 flex gap-4">
            <Link href="/" className="font-semibold text-forest hover:underline">
              View website
            </Link>
            <form action={signOutAction}>
              <button className="font-semibold text-ink/70 hover:text-ink hover:underline">Sign out</button>
            </form>
          </div>
        </div>
      </aside>

      <MobileNav
        items={items}
        staffName={staff.name}
        roleLabel={ROLE_LABELS[staff.role]}
        signOutAction={signOutAction}
        logo={<Image src="/images/lf/logo-mark.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-full bg-white" />}
      />

      <main id="main" className="min-w-0 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-[1100px]">{children}</div>
      </main>

    </div>
  );
}
