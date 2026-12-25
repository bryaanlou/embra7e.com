"use client";

import { useState, type ReactNode } from "react";
import type { GlassPad } from "@/lib/glasspads";
import type { ReviewLink } from "@/components/GlassPadChart";

type Props = {
  pad?: GlassPad;
  reviews: ReviewLink[];
  onChange: (id: string, patch: Partial<GlassPad>) => void;
  onDelete: (id: string) => void;
};

const MAX_IMAGE_PX = 960;

const fieldClass =
  "w-full rounded-md border border-border bg-bg px-2.5 py-1.5 text-fg outline-none focus:border-accent";

/** Resize and re-encode in the browser, which also strips EXIF/GPS data. */
async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  // JPEG has no alpha; without this, transparent areas turn black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))),
      "image/jpeg",
      0.85,
    ),
  );
}

export function GlassPadEditor({ pad, reviews, onChange, onDelete }: Props) {
  const [uploadStatus, setUploadStatus] = useState("");

  if (!pad) {
    return (
      <p className="rounded-2xl border border-border p-5 text-sm text-muted">
        Drag a pad to move it, or select one to edit its details. Nothing
        goes live until you publish.
      </p>
    );
  }

  const { id } = pad;

  async function upload(file: File, name: string) {
    setUploadStatus("Uploading…");
    try {
      const form = new FormData();
      form.set("file", await toJpeg(file), "pad.jpg");
      form.set("name", name);
      const res = await fetch("/api/glasspads/image", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setUploadStatus(body?.error ?? `Upload failed (${res.status})`);
        return;
      }
      const { image } = await res.json();
      onChange(id, { image });
      setUploadStatus("");
    } catch {
      setUploadStatus("Couldn't use that image. Try a JPG, PNG or WebP.");
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border p-5 text-sm">
      <Field label="Name">
        <input
          className={fieldClass}
          value={pad.name}
          onChange={(e) => onChange(id, { name: e.target.value })}
        />
      </Field>
      <Field label="Brand">
        <input
          className={fieldClass}
          value={pad.brand ?? ""}
          onChange={(e) => onChange(id, { brand: e.target.value })}
        />
      </Field>
      <Field label={`Speed: ${pad.speed}`}>
        <input
          type="range"
          min={-100}
          max={100}
          className="w-full accent-accent"
          value={pad.speed}
          onChange={(e) => onChange(id, { speed: Number(e.target.value) })}
        />
      </Field>
      <Field label={`Texture: ${pad.texture}`}>
        <input
          type="range"
          min={-100}
          max={100}
          className="w-full accent-accent"
          value={pad.texture}
          onChange={(e) => onChange(id, { texture: Number(e.target.value) })}
        />
      </Field>
      <Field label="Image">
        <input
          type="file"
          accept="image/*"
          className="w-full text-xs text-muted file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface-hover file:px-2.5 file:py-1.5 file:text-fg"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void upload(file, pad.name);
          }}
        />
      </Field>
      {(uploadStatus || pad.image) && (
        <div className="flex items-center justify-between gap-3 text-xs text-muted">
          <span role="status">{uploadStatus}</span>
          {pad.image && (
            <button
              type="button"
              className="shrink-0 hover:text-fg cursor-pointer"
              onClick={() => onChange(id, { image: undefined })}
            >
              Remove image
            </button>
          )}
        </div>
      )}
      <Field label="Note">
        <textarea
          rows={3}
          className={fieldClass}
          value={pad.note ?? ""}
          onChange={(e) => onChange(id, { note: e.target.value })}
        />
      </Field>
      <Field label="Article">
        <select
          className={fieldClass}
          value={pad.review ?? ""}
          onChange={(e) => onChange(id, { review: e.target.value })}
        >
          <option value="">None</option>
          {reviews.map((r) => (
            <option key={r.slug} value={r.slug}>
              {r.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Product link">
        <input
          type="url"
          placeholder="https://"
          className={fieldClass}
          value={pad.link ?? ""}
          onChange={(e) => onChange(id, { link: e.target.value })}
        />
      </Field>
      <button
        type="button"
        className="text-red-300 hover:text-red-200 cursor-pointer"
        onClick={() => {
          if (window.confirm(`Delete ${pad.name}?`)) onDelete(id);
        }}
      >
        Delete pad
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-muted">{label}</span>
      {children}
    </label>
  );
}
