"use client";

import Image from "next/image";
import Link from "next/link";
import type { GlassPad } from "@/lib/glasspads";
import type { ReviewLink } from "@/components/GlassPadChart";

type Props = {
  pad: GlassPad;
  review?: ReviewLink;
  onClose: () => void;
};

// Native modal: gives us the focus trap, Escape, and focus restore.
function showModal(el: HTMLDialogElement | null) {
  if (el && !el.open) el.showModal();
}

export function GlassPadDialog({ pad, review, onClose }: Props) {
  return (
    <dialog
      ref={showModal}
      onClose={onClose}
      onClick={(e) => {
        // The panel fills the dialog, so a direct hit is the backdrop.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-labelledby="glass-pad-name"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-bg text-fg shadow-2xl backdrop:bg-bg/60 backdrop:backdrop-blur-md motion-safe:animate-[lightbox-zoom_260ms_cubic-bezier(0.16,1,0.3,1)]"
    >
      <div className="relative">
        {pad.image && (
          <div className="relative aspect-[6/5] bg-surface">
            <Image
              src={pad.image}
              alt={`${pad.name} mousepad`}
              fill
              sizes="(min-width: 480px) 448px, 100vw"
              className="object-cover"
            />
          </div>
        )}
        <button
          type="button"
          aria-label="Close"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/80 text-xl leading-none ring-1 ring-border hover:bg-surface transition-colors cursor-pointer"
        >
          ×
        </button>

        <div className="space-y-5 p-6">
          <div className="pr-10">
            {pad.brand && <p className="text-sm text-muted">{pad.brand}</p>}
            <h2 id="glass-pad-name" className="text-xl font-semibold tracking-tight">
              {pad.name}
            </h2>
          </div>

          <div className="space-y-3">
            <Scale low="Slow" high="Fast" value={pad.speed} />
            <Scale low="Smooth" high="Textured" value={pad.texture} />
          </div>

          {pad.note && (
            <p className="whitespace-pre-line leading-relaxed">{pad.note}</p>
          )}

          {(review || pad.link) && (
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {review && (
                <Link
                  href={`/articles/${review.slug}`}
                  className="rounded-full bg-accent px-4 py-2 font-medium text-bg hover:bg-fg transition-colors"
                >
                  Read the review
                </Link>
              )}
              {pad.link && (
                <a
                  href={pad.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-accent transition-colors"
                >
                  Product page ↗
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Scale({ low, high, value }: { low: string; high: string; value: number }) {
  return (
    <div className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-3 text-xs text-muted">
      <span>{low}</span>
      <span className="relative h-1 rounded-full bg-surface-hover">
        <span
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${(value + 100) / 2}%` }}
        />
      </span>
      <span className="text-right">{high}</span>
    </div>
  );
}
