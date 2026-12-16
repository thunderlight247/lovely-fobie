"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CONSULTATION_SPOT, MAX_VIDEO_BYTES } from "@/lib/video-spots";
import { inputClass, labelClass } from "./styles";
import { VideoSpotFields, type SpotOptions } from "./video-spot-fields";

const TYPE_BY_EXT: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm" };
const ENDPOINT = "/admin/media/video";

type Frame = { poster: Blob | null; width: number; height: number; playable: boolean };

/** Grabs a frame about a second in, for the poster. Gives up quietly. */
function grabFrame(file: File): Promise<Frame> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const done = (frame: Frame) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
      resolve(frame);
    };
    const timer = window.setTimeout(() => done({ poster: null, width: video.videoWidth, height: video.videoHeight, playable: video.videoWidth > 0 }), 15000);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onerror = () => {
      window.clearTimeout(timer);
      done({ poster: null, width: 0, height: 0, playable: false });
    };
    video.onloadeddata = () => {
      video.currentTime = Math.min(1, (video.duration || 3) / 3);
    };
    video.onseeked = () => {
      window.clearTimeout(timer);
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return done({ poster: null, width: 0, height: 0, playable: false });
      const scale = Math.min(1, 1280 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return done({ poster: null, width: w, height: h, playable: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => done({ poster: blob, width: w, height: h, playable: true }), "image/jpeg", 0.82);
    };
    video.src = url;
  });
}

async function call(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : `Upload failed (${res.status}).`);
  return data;
}

/** Uploads one video in 10 MB pieces and says where it shows. */
export function VideoAdder({ options }: { options: SpotOptions }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [spot, setSpot] = useState("");
  const [category, setCategory] = useState("");
  const [audience, setAudience] = useState<"website" | "consultation">("website");
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "note"; text: string } | null>(null);
  const busy = progress !== null;

  function choose(f: File | undefined) {
    setStatus(null);
    if (!f) return setFile(null);
    if (f.size > MAX_VIDEO_BYTES) {
      setFile(null);
      return setStatus({ tone: "error", text: "That video is larger than 200 MB. Please trim it or pick a shorter clip." });
    }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 120));
  }

  async function send() {
    if (!file || busy) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const type = TYPE_BY_EXT[ext] ?? file.type;
    if (!Object.values(TYPE_BY_EXT).includes(type)) {
      return setStatus({ tone: "error", text: "Please pick an MP4, MOV or WebM video." });
    }
    setStatus({ tone: "note", text: "Getting the video ready…" });
    setProgress(0);
    const frame = await grabFrame(file);

    let key = "";
    let uploadId = "";
    try {
      const started = await call(`${ENDPOINT}?step=start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, type, size: file.size, private: audience === "consultation" }),
      });
      key = String(started.key);
      uploadId = String(started.uploadId);
      const partSize = Number(started.partSize);
      const total = Math.ceil(file.size / partSize);
      const parts: { part: number; etag: string }[] = [];
      setStatus({ tone: "note", text: "Uploading. Please keep this page open." });
      for (let n = 1; n <= total; n++) {
        const piece = file.slice((n - 1) * partSize, Math.min(n * partSize, file.size));
        const q = new URLSearchParams({ step: "part", key, uploadId, part: String(n) });
        let lastError: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await call(`${ENDPOINT}?${q}`, { method: "PUT", body: piece });
            parts.push({ part: Number(res.part), etag: String(res.etag) });
            lastError = null;
            break;
          } catch (error) {
            lastError = error;
            if (error instanceof Error && /not an MP4/.test(error.message)) break;
          }
        }
        if (lastError) throw lastError;
        setProgress(Math.round((n / total) * 100));
      }

      const form = new FormData();
      form.set("key", key);
      form.set("uploadId", uploadId);
      form.set("parts", JSON.stringify(parts));
      form.set("title", title);
      form.set("spot", audience === "consultation" ? CONSULTATION_SPOT : spot);
      form.set("category", audience === "consultation" ? "" : category);
      if (frame.width) form.set("width", String(frame.width));
      if (frame.height) form.set("height", String(frame.height));
      if (frame.poster) form.set("poster", frame.poster, "poster.jpg");
      const finished = await call(`${ENDPOINT}?step=finish`, { method: "POST", body: form });

      const where =
        audience === "consultation"
          ? "It is ready to send from a client's booking."
          : spot
            ? `It now shows on the ${String(finished.where)}.`
            : "It is saved and not shown yet. Choose where it shows below.";
      setStatus({
        tone: frame.playable ? "ok" : "note",
        text: frame.playable
          ? `Uploaded. ${where}`
          : `Uploaded. ${where} This browser could not play it, so some visitors may not be able to either. On an iPhone, set Camera > Formats to Most Compatible before recording.`,
      });
      setFile(null);
      setTitle("");
      if (input.current) input.current.value = "";
      router.refresh();
    } catch (error) {
      if (key && uploadId) {
        fetch(`${ENDPOINT}?step=abort`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, uploadId }) }).catch(() => {});
      }
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "Upload failed. Please try again." });
    } finally {
      setProgress(null);
    }
  }

  const tone = { ok: "bg-tint text-forest", error: "bg-red-50 text-red-800", note: "bg-mist text-ink" };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="video-file" className={labelClass}>
          Video (MP4, MOV or WebM, up to 200 MB)
        </label>
        <input
          ref={input}
          id="video-file"
          type="file"
          accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
          disabled={busy}
          onChange={(e) => choose(e.target.files?.[0])}
          className="block w-full text-[14px] file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-forest file:px-4 file:font-semibold file:text-white"
        />
        {file && <p className="mt-1 text-[12px] text-ink/60">{(file.size / 1024 / 1024).toFixed(1)} MB</p>}
      </div>
      <div>
        <label htmlFor="video-title" className={labelClass}>
          Short title (for visitors who use screen readers)
        </label>
        <input id="video-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} disabled={busy} className={inputClass} />
      </div>
      <fieldset>
        <legend className={labelClass}>Who sees it</legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["website", "Visitors to the website", "Pick a page below."],
              ["consultation", "Online consultation clients only", "Private. Never on the website."],
            ] as const
          ).map(([value, label, hint]) => (
            <label
              key={value}
              className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-[14px] ${audience === value ? "border-forest bg-tint" : "border-line bg-white"}`}
            >
              <input type="radio" name="audience" value={value} checked={audience === value} disabled={busy} onChange={() => setAudience(value)} />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-[12px] text-ink/60">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {audience === "website" ? (
        <VideoSpotFields
          idPrefix="new-video"
          options={options}
          onChange={(s, c) => {
            setSpot(s);
            setCategory(c);
          }}
        />
      ) : (
        <p className="rounded-lg bg-mist px-3 py-2 text-[13px] text-ink/75">
          To send it, open the client&apos;s booking, tick this video under Consultation videos and send them the private link by WhatsApp
          or SMS. The link works for 30 days.
        </p>
      )}
      <button
        type="button"
        onClick={send}
        disabled={!file || busy}
        className="min-h-11 w-full rounded-lg bg-forest px-4 font-semibold text-white disabled:opacity-50"
      >
        {busy ? `Uploading… ${progress}%` : "Upload video"}
      </button>
      {busy && (
        <div className="h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={progress ?? 0} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-forest transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {status && (
        <p role="status" className={`rounded-lg px-3 py-2 text-[13px] ${tone[status.tone]}`}>
          {status.text}
        </p>
      )}
    </div>
  );
}
