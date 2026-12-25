"use client";

import { useEffect, useState } from "react";
import type { GlassPad } from "@/lib/glasspads";
import type { Version } from "@/lib/glasspads-store";
import type { ReviewLink } from "@/components/GlassPadChart";
import { GlassPadEditor } from "@/components/GlassPadEditor";
import { GlassPadList, GlassPadPlot } from "@/components/GlassPadPlot";

type Props = {
  /** Id of the version `publishedPads` came from. */
  base: string;
  publishedPads: GlassPad[];
  versions: Version[];
  reviews: ReviewLink[];
};

type Draft = { base: string; pads: GlassPad[] };

const DRAFT_KEY = "glasspads-draft";

const pillClass =
  "rounded-full border border-border px-3 py-1 text-muted hover:text-fg hover:border-accent/60 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none";

const newPadId = () => `pad-${Date.now().toString(36)}`;

/** Unpublished changes, unless a newer version was published since. */
function readDraft(base: string): GlassPad[] | null {
  try {
    const draft: Draft | null = JSON.parse(
      localStorage.getItem(DRAFT_KEY) ?? "null",
    );
    return draft?.base === base ? draft.pads : null;
  } catch {
    return null;
  }
}

function writeDraft(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage can be full or blocked; the draft then only lives in this tab.
  }
}

export function GlassPadWorkspace(props: Props) {
  const { reviews } = props;
  const [published, setPublished] = useState<Draft>({
    base: props.base,
    pads: props.publishedPads,
  });
  const [versions, setVersions] = useState(props.versions);
  // null means nothing has changed since the last publish.
  const [draft, setDraft] = useState(() => readDraft(props.base));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const pads = draft ?? published.pads;

  useEffect(() => {
    if (!draft) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft]);

  // Takes an updater so an upload finishing late can't undo newer edits.
  function change(update: (current: GlassPad[]) => GlassPad[]) {
    setDraft((current) => {
      const next = update(current ?? published.pads);
      writeDraft({ base: published.base, pads: next });
      return next;
    });
    setMessage("");
  }

  function updatePad(id: string, patch: Partial<GlassPad>) {
    change((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function addPad() {
    const id = newPadId();
    change((list) => [...list, { id, name: "New pad", speed: 0, texture: 0 }]);
    setSelectedId(id);
  }

  function deletePad(id: string) {
    change((list) => list.filter((p) => p.id !== id));
    setSelectedId(null);
  }

  function discard() {
    if (!window.confirm("Discard all unpublished changes?")) return;
    writeDraft(null);
    setDraft(null);
    setSelectedId(null);
    setMessage("");
  }

  async function publish() {
    setBusy(true);
    setMessage("Publishing…");
    try {
      const res = await fetch("/api/glasspads", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base: published.base, pads }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(`Not published: ${body?.error ?? `error ${res.status}`}`);
        return;
      }
      writeDraft(null);
      setPublished({ base: body.id, pads });
      setVersions((list) => [body, ...list]);
      setDraft(null);
      setMessage("Published");
    } catch {
      setMessage("Not published: no connection. Your changes are still here.");
    } finally {
      setBusy(false);
    }
  }

  async function loadVersion(id: string) {
    if (draft && !window.confirm("Replace your unpublished changes?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/glasspads?version=${id}`);
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(body?.error ?? "Couldn't load that version");
        return;
      }
      change(() => body.pads);
      setSelectedId(null);
      setMessage("Older version loaded. Publish to make it live.");
    } catch {
      setMessage("Couldn't load that version: no connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={publish}
          disabled={!draft || busy}
          className="rounded-full bg-accent px-3 py-1 font-medium text-bg hover:bg-fg transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          Publish
        </button>
        <button type="button" onClick={addPad} disabled={busy} className={pillClass}>
          Add pad
        </button>
        {draft && (
          <button type="button" onClick={discard} disabled={busy} className={pillClass}>
            Discard changes
          </button>
        )}
        <span role="status" className="text-muted">
          {message || (draft ? "Unpublished changes" : "")}
        </span>
      </div>

      <div
        // Freeze edits mid-publish so none are lost when the draft clears.
        inert={busy}
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]"
      >
        <GlassPadPlot
          pads={pads}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onMove={updatePad}
        />
        <GlassPadEditor
          key={selectedId}
          pad={pads.find((p) => p.id === selectedId)}
          reviews={reviews}
          onChange={updatePad}
          onDelete={deletePad}
        />
        <GlassPadList
          pads={pads}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 text-sm text-muted">
        <details>
          <summary className="cursor-pointer hover:text-fg">
            Published versions
          </summary>
          <ul className="mt-3 space-y-2">
            {[...versions, { id: "", publishedAt: 0 }].map((v) => (
              <li key={v.id} className="flex items-center gap-3">
                <span>
                  {v.id
                    ? new Date(v.publishedAt).toLocaleString()
                    : "Original chart"}
                </span>
                {v.id === published.base ? (
                  <span>Live now</span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => loadVersion(v.id)}
                    className="text-accent hover:text-fg cursor-pointer"
                  >
                    Load
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
        <form action="/api/editor/logout" method="post">
          <button type="submit" className="hover:text-fg cursor-pointer">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
