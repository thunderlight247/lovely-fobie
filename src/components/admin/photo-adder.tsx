"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { preparePhoto } from "./image-uploader";
import { inputClass, labelClass } from "./styles";

const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;
const MAX_AT_ONCE = 20;

type Item = { name: string; state: "waiting" | "uploading" | "done" | "error"; message?: string };

/**
 * Adds one or more new photos to the work gallery (with a category) or to a
 * product's extra photos. Each photo is resized in the browser, then sent to
 * /admin/media/library one at a time.
 */
export function PhotoAdder({
  kind,
  product,
  categories,
  defaultCategory,
  buttonText = "Add photos",
}: {
  kind: "gallery" | "product";
  product?: string;
  categories?: { id: number; name: string }[];
  defaultCategory?: number | null;
  buttonText?: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState(defaultCategory ? String(defaultCategory) : "");
  const [alt, setAlt] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputId = `add-${kind}-${product ?? "gallery"}`;

  function update(i: number, patch: Partial<Item>) {
    setItems((list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }

  async function addFiles(files: File[]) {
    if (!files.length || busy) return;
    const chosen = files.slice(0, MAX_AT_ONCE);
    const list: Item[] = chosen.map((f) => ({ name: f.name || "photo", state: "waiting" }));
    if (files.length > MAX_AT_ONCE) list.push({ name: `${files.length - MAX_AT_ONCE} more`, state: "error", message: `Only ${MAX_AT_ONCE} at a time. Add the rest after these.` });
    setItems(list);
    setBusy(true);
    let added = 0;
    for (let i = 0; i < chosen.length; i++) {
      const file = chosen[i];
      update(i, { state: "uploading" });
      if (file.type && !file.type.startsWith("image/")) {
        update(i, { state: "error", message: "Not a photo." });
        continue;
      }
      if (file.size > MAX_ORIGINAL_BYTES) {
        update(i, { state: "error", message: "Too large (25 MB max)." });
        continue;
      }
      try {
        const photo = await preparePhoto(file, false);
        const form = new FormData();
        form.set("kind", kind);
        if (product) form.set("product", product);
        if (kind === "gallery") form.set("category", category);
        form.set("alt", alt);
        form.set("file", photo.blob, `photo.${photo.blob.type.split("/")[1] ?? "jpg"}`);
        const res = await fetch("/admin/media/library", { method: "POST", body: form });
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(data.error || `Upload failed (error ${res.status}).`);
        update(i, { state: "done" });
        added++;
      } catch (err) {
        const message =
          err instanceof Error && err.message !== "encode failed" && err.message !== "no canvas"
            ? err.message
            : "Could not open this photo. On iPhone: Settings → Camera → Formats → Most Compatible.";
        update(i, { state: "error", message });
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    if (added) {
      setAlt("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-3">
      {kind === "gallery" && categories && (
        <div>
          <label htmlFor={`${inputId}-cat`} className={labelClass}>
            Category for the new photos
          </label>
          <select id={`${inputId}-cat`} value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} disabled={busy}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor={`${inputId}-alt`} className={labelClass}>
          Short description <span className="font-normal text-ink/60">(optional, for blind visitors and Google)</span>
        </label>
        <input
          id={`${inputId}-alt`}
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          maxLength={200}
          placeholder={kind === "gallery" ? "e.g. Knotless braids, waist length" : "e.g. Back of the bottle"}
          className={inputClass}
          disabled={busy}
        />
      </div>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => void addFiles(Array.from(e.target.files ?? []))}
        aria-label={buttonText}
      />
      <div
        data-dragging={dragging || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(Array.from(e.dataTransfer.files ?? []));
        }}
        className="lf-drop flex flex-wrap items-center gap-3 rounded-lg border-2 border-dashed border-line p-3"
      >
        <label
          htmlFor={inputId}
          aria-disabled={busy || undefined}
          className={`lf-btn inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-forest px-4 text-[14px] font-bold text-white hover:bg-forest-deep ${busy ? "pointer-events-none opacity-60" : ""}`}
        >
          {busy ? "Adding…" : buttonText}
        </label>
        <span className="text-[12px] text-ink/60">{dragging ? "Drop the photos here" : "Pick several at once, or drag them here. Phone photos are fine."}</span>
      </div>
      {items.length > 0 && (
        <ul className="space-y-1 text-[13px]" aria-live="polite">
          {items.map((x, i) => (
            <li key={i} className={x.state === "error" ? "text-red-800" : x.state === "done" ? "text-forest-deep" : "text-ink/70"}>
              {x.state === "done" ? "✓" : x.state === "error" ? "✕" : x.state === "uploading" ? "…" : "·"} {x.name}
              {x.message ? `: ${x.message}` : x.state === "uploading" ? ": adding" : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
