import { isEditorRequest, parseGlassPads, saveGlassPads } from "@/lib/glasspads";

/** Dev-only: replace content/glasspads.json with the editor's list. */
export async function PUT(request: Request) {
  if (!isEditorRequest(request)) return new Response(null, { status: 404 });

  try {
    saveGlassPads(parseGlassPads(await request.json()));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Save failed";
    return Response.json({ error: message }, { status: 400 });
  }
  return Response.json({ ok: true });
}
