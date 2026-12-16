"use client";

import { useActionState, useState } from "react";
import { revokeVideoShareAction, sendVideosAction, type VideoShareState } from "@/app/admin/video-actions";
import { formatDateTime } from "@/lib/admin-format";
import { WhatsAppIcon } from "@/components/ui/icons";
import { SubmitButton } from "./forms";

type Share = { id: number; created_at: string; expires_at: string; revoked_at: string | null; open_count: number; last_opened_at: string | null; count: number };

/** Ticks private consultation videos and makes a 30-day link for this booking's client. */
export function VideoSender({
  bookingId,
  videos,
  shares,
}: {
  bookingId: number;
  videos: { id: number; title: string }[];
  shares: Share[];
}) {
  const [state, action] = useActionState<VideoShareState, FormData>(sendVideosAction, {});
  const [copied, setCopied] = useState(false);
  const now = Date.now();

  return (
    <div>
      <form action={action} className="space-y-3">
        <input type="hidden" name="bookingId" value={bookingId} />
        <fieldset className="space-y-1.5">
          <legend className="sr-only">Videos to send</legend>
          {videos.map((v, i) => (
            <label key={v.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 text-[14px]">
              <input type="checkbox" name="video" value={v.id} defaultChecked={videos.length === 1} />
              <span>{v.title || `Consultation video ${i + 1}`}</span>
            </label>
          ))}
        </fieldset>
        <SubmitButton pendingText="Creating link…" className="w-full sm:w-auto">
          {state.link ? "Create Another Link" : "Create Private Link"}
        </SubmitButton>
      </form>

      {state.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[14px] text-red-800">{state.error}</p>}
      {state.link && (
        <div className="mt-3 space-y-2 rounded-md border-2 border-dashed border-forest bg-white p-3">
          <p className="text-[13px] font-bold text-forest-deep">Private link created. It works until {state.until}. Send it to the client:</p>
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
            {state.sms && (
              <a href={state.sms} className="inline-flex min-h-10 items-center rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest">
                Send By SMS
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
          {state.sms && <p className="text-[12px] text-ink/60">Send By SMS opens the messages app on this phone.</p>}
        </div>
      )}

      {shares.length > 0 && (
        <ul className="mt-4 divide-y divide-line text-[14px]">
          {shares.map((s) => {
            const live = !s.revoked_at && new Date(s.expires_at).getTime() > now;
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <span className="block text-[12px] text-ink/65">
                  {s.count} video{s.count === 1 ? "" : "s"} · sent {formatDateTime(s.created_at)} ·{" "}
                  {s.revoked_at
                    ? `turned off ${formatDateTime(s.revoked_at)}`
                    : !live
                      ? "expired"
                      : s.open_count
                        ? `opened ${s.open_count}× · works until ${formatDateTime(s.expires_at)}`
                        : `not opened yet · works until ${formatDateTime(s.expires_at)}`}
                </span>
                {live && (
                  <form action={revokeVideoShareAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <SubmitButton variant="quiet" pendingText="…" className="min-h-9 px-3 text-[13px]">
                      Turn off link
                    </SubmitButton>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
