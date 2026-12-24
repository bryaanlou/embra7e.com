import GithubSlugger from "github-slugger";
import { rejectNonEditor } from "@/lib/editor-auth";
import { canPublish, saveImage } from "@/lib/glasspads-store";

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Store a JPEG. The editor re-encodes images in the browser first, which
 * resizes them and drops EXIF.
 */
export async function POST(request: Request) {
  const rejected = await rejectNonEditor(request);
  if (rejected) return rejected;
  if (!canPublish()) {
    return Response.json({ error: "Storage isn't connected" }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size > MAX_BYTES) {
    return Response.json({ error: "Expected a JPEG under 3 MB" }, { status: 400 });
  }
  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) {
    return Response.json({ error: "Expected a JPEG" }, { status: 400 });
  }

  const slug =
    new GithubSlugger()
      .slug(String(form?.get("name") ?? "").slice(0, 80))
      .replace(/[^a-z0-9-]/g, "")
      .replace(/^-+|-+$/g, "") || "pad";
  try {
    return Response.json({ image: await saveImage(slug, file) });
  } catch (error) {
    console.error("Glasspads image upload failed", error);
    return Response.json({ error: "Storage error" }, { status: 502 });
  }
}
