import { GlassPadChart } from "@/components/GlassPadChart";
import { PageEnter } from "@/components/PageEnter";
import { getAllArticles } from "@/lib/articles";
import { getGlassPads } from "@/lib/glasspads";

export const metadata = {
  title: "Glasspad Chart — embrace",
  description: "Glasspads charted by speed and texture.",
};

export default function GlassPadsPage() {
  const reviews = getAllArticles().map(({ slug, title }) => ({ slug, title }));

  return (
    <PageEnter className="max-w-6xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Glasspad Chart</h1>
        <p className="text-muted">
          Glasspads by speed and texture. Select one for details.
        </p>
      </div>
      <GlassPadChart
        initialPads={getGlassPads()}
        reviews={reviews}
        canEdit={process.env.NODE_ENV === "development"}
      />
    </PageEnter>
  );
}
