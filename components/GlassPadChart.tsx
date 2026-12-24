"use client";

import { useState } from "react";
import type { GlassPad } from "@/lib/glasspads";
import { GlassPadDialog } from "@/components/GlassPadDialog";
import { GlassPadList, GlassPadPlot } from "@/components/GlassPadPlot";

export type ReviewLink = { slug: string; title: string };

type Props = { pads: GlassPad[]; reviews: ReviewLink[] };

export function GlassPadChart({ pads, reviews }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = pads.find((p) => p.id === selectedId);

  return (
    <div className="space-y-4">
      <GlassPadPlot pads={pads} onSelect={setSelectedId} />
      <GlassPadList pads={pads} onSelect={setSelectedId} />
      {selected && (
        <GlassPadDialog
          pad={selected}
          review={reviews.find((r) => r.slug === selected.review)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
