import type { Metadata } from "next";
import { GlassPadWorkspaceLoader } from "@/components/GlassPadWorkspaceLoader";
import { getAllArticles } from "@/lib/articles";
import { getGitHubApp, isEditor } from "@/lib/editor-auth";
import { canPublish, listVersions, readVersion } from "@/lib/glasspads-store";

export const metadata: Metadata = {
  title: "Edit chart — embrace",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  denied: "That GitHub account can't edit this chart.",
  failed: "Sign-in didn't finish. Try again.",
  setup: "Sign-in isn't set up yet.",
};

async function loadChart() {
  try {
    const versions = await listVersions();
    const base = versions[0]?.id ?? "";
    return { versions, base, pads: await readVersion(base) };
  } catch (error) {
    console.error("Glasspads editor failed to load", error);
    return null;
  }
}

export default async function EditGlassPadsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await isEditor())) {
    const { error } = await searchParams;
    const message = getGitHubApp() ? ERRORS[error ?? ""] : ERRORS.setup;
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Edit chart</h1>
        {message && <p className="text-muted">{message}</p>}
        {getGitHubApp() && (
          // A plain link: this route redirects to another site.
          <a
            href="/api/editor/login"
            className="inline-block rounded-full bg-accent px-4 py-2 text-sm font-medium text-bg hover:bg-fg transition-colors"
          >
            Sign in with GitHub
          </a>
        )}
      </div>
    );
  }

  const chart = await loadChart();
  const reviews = getAllArticles().map(({ slug, title }) => ({ slug, title }));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit chart</h1>
      {!canPublish() ? (
        <p className="text-muted">Storage isn&apos;t connected yet.</p>
      ) : chart ? (
        <GlassPadWorkspaceLoader
          key={chart.base}
          base={chart.base}
          publishedPads={chart.pads}
          versions={chart.versions}
          reviews={reviews}
        />
      ) : (
        <p className="text-muted">
          Couldn&apos;t load the chart from storage. Reload to try again.
        </p>
      )}
    </div>
  );
}
