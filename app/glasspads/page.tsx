import { GlassPadChart } from "@/components/GlassPadChart";
import { PageEnter } from "@/components/PageEnter";
import { getAllArticles } from "@/lib/articles";
import { getPublishedPads } from "@/lib/glasspads-store";

export const metadata = {
  title: "Glasspad Chart — embrace",
  description: "How glasspads feel to me, by speed and texture.",
};

// Publishing refreshes the page right away; this is only a safety net.
export const revalidate = 86400;

export default async function GlassPadsPage() {
  const pads = await getPublishedPads();
  const reviews = getAllArticles().map(({ slug, title }) => ({ slug, title }));

  return (
    <PageEnter className="max-w-6xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Glasspad Chart</h1>
        <p className="text-muted">
          How glasspads feel to me, by speed and texture.
        </p>
      </div>
      <GlassPadChart pads={pads} reviews={reviews} />
    </PageEnter>
  );
}
