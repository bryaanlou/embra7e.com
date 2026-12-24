import fs from "fs";
import path from "path";
import GithubSlugger from "github-slugger";
import { isEditorRequest } from "@/lib/glasspads";

/**
 * Dev-only: store a JPEG in public/media/glasspads. The editor re-encodes
 * images in the browser first, which resizes them and drops EXIF. Filenames
 * are unique per upload so a replaced image is never served from cache.
 */
export async function POST(request: Request) {
  if (!isEditorRequest(request)) return new Response(null, { status: 404 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "image/jpeg") {
    return Response.json({ error: "Expected a JPEG" }, { status: 400 });
  }

  const slug =
    new GithubSlugger()
      .slug(String(form.get("name") ?? ""))
      .replace(/[^\p{L}\p{N}-]/gu, "") || "pad";
  const filename = `${slug}-${Date.now().toString(36)}.jpg`;
  const dir = path.join(process.cwd(), "public/media/glasspads");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, filename),
    Buffer.from(await file.arrayBuffer()),
  );
  return Response.json({ image: `/media/glasspads/${filename}` });
}
