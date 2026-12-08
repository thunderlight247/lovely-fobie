"use client";

import { useActionState, useState } from "react";
import { sendGuidesAction, type GuideLinkState } from "@/app/admin/actions";
import { WhatsAppIcon } from "@/components/ui/icons";
import { SubmitButton } from "./forms";
import { inputClass, labelClass } from "./styles";

/** Creates a private guide link and offers to send it on WhatsApp. */
export function GuideSender({ bookingId, compact = false }: { bookingId?: number; compact?: boolean }) {
  const [state, action] = useActionState<GuideLinkState, FormData>(sendGuidesAction, {});
  const [copied, setCopied] = useState(false);

  return (
    <div>
      <form action={action} className="space-y-3">
        {bookingId ? (
          <input type="hidden" name="bookingId" value={bookingId} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="g-name" className={labelClass}>
                Client name
              </label>
              <input id="g-name" name="clientName" required maxLength={120} className={inputClass} />
            </div>
            <div>
              <label htmlFor="g-phone" className={labelClass}>
                WhatsApp number
              </label>
              <input id="g-phone" name="phone" type="tel" maxLength={40} placeholder="024 000 0000" className={inputClass} />
            </div>
          </div>
        )}
        <SubmitButton pendingText="Creating link…" className={compact ? "" : "w-full sm:w-auto"}>
          {state.link ? "Create Another Link" : "Send The 3 Guides"}
        </SubmitButton>
      </form>

      {state.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[14px] text-red-800">{state.error}</p>}
      {state.link && (
        <div className="mt-3 space-y-2 rounded-md border-2 border-dashed border-forest bg-white p-3">
          <p className="text-[13px] font-bold text-forest-deep">Private link created. Send it to the client:</p>
          <p className="break-all font-mono text-[12px] text-ink/80">{state.link}</p>
          <div className="flex flex-wrap gap-2">
            {state.whatsapp && (
              <a
                href={state.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#25d366] px-4 text-[14px] font-bold text-white hover:brightness-95"
              >
                <WhatsAppIcon width={16} height={16} /> Send On WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(state.link ?? "").then(() => setCopied(true), () => {});
              }}
              className="inline-flex min-h-10 items-center rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest"
            >
              {copied ? "Copied ✓" : "Copy Link"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
