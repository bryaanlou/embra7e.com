"use client";

import { useRef, useState, type PointerEvent } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { GlassPad } from "@/lib/glasspads";
import { GlassPadDialog } from "@/components/GlassPadDialog";

// Only rendered in development, so visitors never download it.
const GlassPadEditor = dynamic(() =>
  import("@/components/GlassPadEditor").then((m) => m.GlassPadEditor),
);

export type ReviewLink = { slug: string; title: string };

type Props = {
  initialPads: GlassPad[];
  reviews: ReviewLink[];
  canEdit: boolean;
};

type Drag = {
  id: string;
  startX: number;
  startY: number;
  speed: number;
  texture: number;
  moved: boolean;
};

const DRAG_THRESHOLD_PX = 4;
const SAVE_DELAY_MS = 400;

const clampScore = (n: number) => Math.max(-100, Math.min(100, Math.round(n)));

const newPadId = () => `pad-${Date.now().toString(36)}`;

export function GlassPadChart({ initialPads, reviews, canEdit }: Props) {
  const [pads, setPads] = useState(initialPads);
  const [editing, setEditing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  const plotRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const latestPads = useRef(initialPads);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const selected = pads.find((p) => p.id === selectedId);

  async function save() {
    try {
      const res = await fetch("/api/glasspads", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(latestPads.current),
      });
      if (res.ok) {
        setStatus("Saved");
      } else {
        const body = await res.json().catch(() => null);
        setStatus(`Not saved: ${body?.error ?? `error ${res.status}`}`);
      }
    } catch {
      setStatus("Not saved: dev server unreachable");
    }
  }

  function change(next: GlassPad[]) {
    latestPads.current = next;
    setPads(next);
    setStatus("Saving…");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      // Queued so an older save can't land after a newer one.
      saveQueue.current = saveQueue.current.then(save);
    }, SAVE_DELAY_MS);
  }

  function updatePad(id: string, patch: Partial<GlassPad>) {
    change(
      latestPads.current.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  }

  function addPad() {
    const id = newPadId();
    change([
      ...latestPads.current,
      { id, name: "New pad", speed: 0, texture: 0 },
    ]);
    setSelectedId(id);
  }

  function deletePad(id: string) {
    change(latestPads.current.filter((p) => p.id !== id));
    setSelectedId(null);
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>, pad: GlassPad) {
    if (!editing || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: pad.id,
      startX: e.clientX,
      startY: e.clientY,
      speed: pad.speed,
      texture: pad.texture,
      moved: false,
    };
    setSelectedId(pad.id);
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const plot = plotRef.current;
    if (!drag || !plot) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const rect = plot.getBoundingClientRect();
    updatePad(drag.id, {
      speed: clampScore(drag.speed + (dx / rect.width) * 200),
      texture: clampScore(drag.texture - (dy / rect.height) * 200),
    });
  }

  function endDrag() {
    dragRef.current = null;
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            aria-pressed={editing}
            onClick={() => {
              setEditing(!editing);
              setSelectedId(null);
            }}
            className="rounded-full border border-border px-3 py-1 text-muted hover:text-fg hover:border-accent/60 transition-colors cursor-pointer"
          >
            {editing ? "Done" : "Edit"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={addPad}
              className="rounded-full bg-accent px-3 py-1 font-medium text-bg hover:bg-fg transition-colors cursor-pointer"
            >
              Add pad
            </button>
          )}
          <span role="status" className="text-muted">
            {status}
          </span>
        </div>
      )}

      <div
        className={
          editing ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]" : undefined
        }
      >
        <div
          className="relative self-start aspect-[4/5] sm:aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-surface/30 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-[size:24px_24px]"
        >
          <div aria-hidden className="absolute inset-0 text-xs text-muted">
            <div className="absolute inset-y-0 left-1/2 w-px bg-surface-hover" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-surface-hover" />
            <span className="absolute top-3 left-1/2 ml-2">↑ Textured</span>
            <span className="absolute bottom-3 left-1/2 ml-2">↓ Smooth</span>
            <span className="absolute left-3 top-1/2 mt-2">← Slow</span>
            <span className="absolute right-3 top-1/2 mt-2">Fast →</span>
          </div>

          {/* Inset so tiles at the extremes stay inside the frame. */}
          <div
            ref={plotRef}
            className="absolute inset-x-10 top-10 bottom-14 sm:inset-x-14"
          >
            {pads.map((pad) => (
              <button
                key={pad.id}
                type="button"
                aria-label={`${[pad.brand, pad.name].filter(Boolean).join(" ")}, speed ${pad.speed}, texture ${pad.texture}`}
                aria-haspopup={editing ? undefined : "dialog"}
                onClick={() => setSelectedId(pad.id)}
                onPointerDown={(e) => onPointerDown(e, pad)}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                style={{
                  left: `${(pad.speed + 100) / 2}%`,
                  top: `${(100 - pad.texture) / 2}%`,
                }}
                className={`group absolute w-11 sm:w-16 -translate-x-1/2 -translate-y-1/2 select-none rounded-md outline-none hover:z-10 focus-visible:z-10 ${
                  editing
                    ? "touch-none cursor-grab active:cursor-grabbing"
                    : "cursor-pointer"
                } ${selectedId === pad.id ? "z-20" : ""}`}
              >
                <span
                  className={`relative block aspect-[6/5] overflow-hidden rounded-md bg-surface-hover shadow-lg ring-1 transition-shadow group-hover:ring-2 group-hover:ring-accent group-focus-visible:ring-2 group-focus-visible:ring-accent ${
                    editing && selectedId === pad.id
                      ? "ring-2 ring-accent"
                      : "ring-bg"
                  }`}
                >
                  {pad.image ? (
                    <Image
                      src={pad.image}
                      alt=""
                      fill
                      draggable={false}
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-lg font-semibold text-muted">
                      {Array.from(pad.name)[0]}
                    </span>
                  )}
                </span>
                <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 whitespace-nowrap text-[11px] sm:text-xs font-medium text-fg [text-shadow:0_0_4px_var(--color-bg),0_0_4px_var(--color-bg)]">
                  {pad.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {editing && (
          <GlassPadEditor
            key={selectedId}
            pad={selected}
            reviews={reviews}
            onChange={updatePad}
            onDelete={deletePad}
          />
        )}
      </div>

      {!editing && selected && (
        <GlassPadDialog
          pad={selected}
          review={reviews.find((r) => r.slug === selected.review)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
