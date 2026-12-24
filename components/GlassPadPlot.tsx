"use client";

import { useRef, type PointerEvent } from "react";
import Image from "next/image";
import type { GlassPad } from "@/lib/glasspads";

type Props = {
  pads: GlassPad[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  /** Makes tiles draggable. */
  onMove?: (id: string, position: { speed: number; texture: number }) => void;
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

const clampScore = (n: number) => Math.max(-100, Math.min(100, Math.round(n)));

function PadImage({ pad }: { pad: GlassPad }) {
  return pad.image ? (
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
  );
}

export function GlassPadPlot({ pads, selectedId, onSelect, onMove }: Props) {
  const plotRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);

  function onPointerDown(e: PointerEvent<HTMLButtonElement>, pad: GlassPad) {
    if (!onMove || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: pad.id,
      startX: e.clientX,
      startY: e.clientY,
      speed: pad.speed,
      texture: pad.texture,
      moved: false,
    };
    onSelect(pad.id);
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    const plot = plotRef.current;
    if (!drag || !plot || !onMove) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const rect = plot.getBoundingClientRect();
    onMove(drag.id, {
      speed: clampScore(drag.speed + (dx / rect.width) * 200),
      texture: clampScore(drag.texture - (dy / rect.height) * 200),
    });
  }

  function endDrag() {
    dragRef.current = null;
  }

  return (
    <div className="relative self-start aspect-[4/5] sm:aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-surface/30 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-[size:24px_24px]">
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
        className="absolute inset-x-6 inset-y-8 sm:inset-x-14 sm:top-10 sm:bottom-14"
      >
        {pads.map((pad) => (
          <button
            key={pad.id}
            type="button"
            aria-label={`${[pad.brand, pad.name].filter(Boolean).join(" ")}, speed ${pad.speed}, texture ${pad.texture}`}
            aria-haspopup={onMove ? undefined : "dialog"}
            onClick={() => onSelect(pad.id)}
            onPointerDown={(e) => onPointerDown(e, pad)}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{
              left: `${(pad.speed + 100) / 2}%`,
              top: `${(100 - pad.texture) / 2}%`,
            }}
            className={`group absolute w-9 sm:w-16 -translate-x-1/2 -translate-y-1/2 select-none rounded-md outline-none hover:z-10 focus-visible:z-10 ${
              onMove
                ? "touch-none cursor-grab active:cursor-grabbing"
                : "cursor-pointer"
            } ${selectedId === pad.id ? "z-20" : ""}`}
          >
            <span
              className={`relative block aspect-[6/5] overflow-hidden rounded-md bg-surface-hover shadow-lg ring-1 transition-shadow group-hover:ring-2 group-hover:ring-accent group-focus-visible:ring-2 group-focus-visible:ring-accent ${
                onMove && selectedId === pad.id ? "ring-2 ring-accent" : "ring-bg"
              }`}
            >
              <PadImage pad={pad} />
            </span>
            {/* Names collide on narrow screens; the list below has them. */}
            <span className="absolute top-full left-1/2 mt-1 hidden -translate-x-1/2 whitespace-nowrap text-xs font-medium text-fg sm:block [text-shadow:0_0_4px_var(--color-bg),0_0_4px_var(--color-bg)]">
              {pad.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Phone-only list, so pads hidden under others can still be reached. */
export function GlassPadList({
  pads,
  selectedId,
  onSelect,
}: Pick<Props, "pads" | "selectedId" | "onSelect">) {
  const sorted = [...pads].sort((a, b) =>
    `${a.brand ?? ""} ${a.name}`.localeCompare(`${b.brand ?? ""} ${b.name}`),
  );
  return (
    <ul className="sm:hidden divide-y divide-border rounded-2xl border border-border">
      {sorted.map((pad) => (
        <li key={pad.id}>
          <button
            type="button"
            onClick={() => onSelect(pad.id)}
            className={`flex w-full items-center gap-3 px-3 py-2.5 text-left ${
              selectedId === pad.id ? "bg-surface" : ""
            }`}
          >
            <span className="relative block w-12 shrink-0 aspect-[6/5] overflow-hidden rounded-md bg-surface-hover">
              <PadImage pad={pad} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{pad.name}</span>
              {pad.brand && (
                <span className="block truncate text-sm text-muted">
                  {pad.brand}
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
