import Image from "@/components/ui/image";
import type { ReactNode } from "react";

export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[400px] rounded-xl bg-white p-6 shadow-[0_10px_40px_rgb(14_85_54/0.12)] sm:p-8">
        <div className="flex items-center gap-3">
          <Image src="/images/lf/logo-mark.png" alt="" width={48} height={48} className="size-12 rounded-full" />
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-forest">Lovely Fobie</p>
            <p className="text-[13px] text-ink/70">Studio Desk</p>
          </div>
        </div>
        <h1 className="mt-6 text-[28px] leading-tight text-forest-deep">{title}</h1>
        {intro && <div className="mt-2 text-[15px] leading-relaxed text-ink/80">{intro}</div>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
