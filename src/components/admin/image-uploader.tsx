"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass } from "./styles";

const MAX_SIDE = 2000;

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Shrinks the photo to at most 2000 px on its longest side and re-encodes it
 * (WebP where the browser can, else PNG/JPEG). Re-encoding also drops hidden
 * camera data such as GPS location. Phone rotation is applied first.
 */
async function preparePhoto(file: File, keepTransparency: boolean) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  if (!keepTransparency) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await toBlob(canvas, "image/webp", 0.86);
  if (!blob || blob.type !== "image/webp") {
    blob = await toBlob(canvas, keepTransparency ? "image/png" : "image/jpeg", 0.88);
  }
  if (!blob) throw new Error("encode failed");
  return { blob, width, height };
}

export function ImageUploader({
  slot,
  label,
  defaultAlt,
  cutout = false,
}: {
  slot: string;
  label: string;
  defaultAlt: string;
  cutout?: boolean;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [prepared, setPrepared] = useState<{ blob: Blob; width: number; height: number; preview: string } | null>(null);
  const [alt, setAlt] = useState(defaultAlt);
  const [busy, setBusy] = useState<"reading" | "uploading" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    if (prepared) URL.revokeObjectURL(prepared.preview);
    setPrepared(null);
    setError(null);
    if (input.current) input.current.value = "";
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy("reading");
    try {
      const photo = await preparePhoto(file, cutout);
      setPrepared({ ...photo, preview: URL.createObjectURL(photo.blob) });
    } catch {
      setError("This photo could not be opened. Please choose a JPEG or PNG (on iPhone: Settings → Camera → Formats → Most Compatible).");
    } finally {
      setBusy(null);
    }
  }

  async function upload() {
    if (!prepared) return;
    setBusy("uploading");
    setError(null);
    const form = new FormData();
    form.set("slot", slot);
    form.set("alt", alt);
    form.set("width", String(prepared.width));
    form.set("height", String(prepared.height));
    form.set("file", prepared.blob, `${slot}.${prepared.blob.type.split("/")[1] ?? "jpg"}`);
    try {
      const res = await fetch("/admin/media", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <input
        ref={input}
        id={`file-${slot}`}
        type="file"
        accept="image/*"
        onChange={onPick}
        className="sr-only"
        aria-label={`Choose a new photo for ${label}`}
      />
      {!prepared ? (
        <label
          htmlFor={`file-${slot}`}
          className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-forest px-4 text-[14px] font-bold text-white hover:bg-forest-deep"
        >
          {busy === "reading" ? "Opening…" : "Replace photo"}
        </label>
      ) : (
        <div className="space-y-3 rounded-lg border border-line bg-mist p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview of an unsaved file */}
          <img
            src={prepared.preview}
            alt="Preview of the new photo"
            className={`max-h-48 w-auto rounded ${cutout ? "bg-[repeating-conic-gradient(#e3efe8_0_25%,#fff_0_50%)] bg-[length:16px_16px]" : ""}`}
          />
          <p className="text-[12px] text-ink/60">
            {prepared.width} × {prepared.height} px · {(prepared.blob.size / 1024).toFixed(0)} KB
          </p>
          <div>
            <label htmlFor={`alt-${slot}`} className={labelClass}>
              Short description <span className="font-normal text-ink/60">(for blind visitors and Google)</span>
            </label>
            <input id={`alt-${slot}`} value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={inputClass} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={upload}
              disabled={busy !== null}
              className="inline-flex min-h-10 items-center rounded-md bg-forest px-4 text-[14px] font-bold text-white hover:bg-forest-deep disabled:opacity-60"
            >
              {busy === "uploading" ? "Uploading…" : "Save photo"}
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={busy !== null}
              className="inline-flex min-h-10 items-center rounded-md border border-line bg-white px-4 text-[14px] font-bold hover:border-forest"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-800">{error}</p>}
    </div>
  );
}
