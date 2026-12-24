"use client";

import dynamic from "next/dynamic";

// Browser only: the workspace restores unpublished changes from localStorage.
export const GlassPadWorkspaceLoader = dynamic(
  () => import("@/components/GlassPadWorkspace").then((m) => m.GlassPadWorkspace),
  { ssr: false, loading: () => <p className="text-muted">Loading…</p> },
);
