import type { NextRequest } from "next/server";
import { isEditor, rejectNonEditor } from "@/lib/editor-auth";
import { parseGlassPads, type GlassPad } from "@/lib/glasspads";
import {
  canPublish,
  COMMITTED,
  listVersions,
  publish,
  readVersion,
} from "@/lib/glasspads-store";

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/** Load an older version into the editor. */
export async function GET(request: NextRequest) {
  if (!(await isEditor())) return fail("Signed out. Sign in again.", 401);
  const id = request.nextUrl.searchParams.get("version") ?? COMMITTED;
  try {
    return Response.json({ pads: await readVersion(id) });
  } catch {
    return fail("Couldn't load that version", 404);
  }
}

/** Publish a new version, unless a newer one than the editor's base exists. */
export async function PUT(request: Request) {
  const rejected = await rejectNonEditor(request);
  if (rejected) return rejected;
  if (!canPublish()) return fail("Storage isn't connected", 503);

  let base: unknown;
  let pads: GlassPad[];
  try {
    const body = await request.json();
    base = body.base;
    pads = parseGlassPads(body.pads);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Invalid data", 400);
  }

  try {
    const [latest] = await listVersions(1);
    // Ids count down, so a smaller id is a newer version.
    if (latest && (base === COMMITTED || latest.id < String(base))) {
      return fail("The chart was changed somewhere else", 409);
    }
    return Response.json(await publish(pads));
  } catch (error) {
    console.error("Glasspads publish failed", error);
    return fail("Storage error. Your changes are still here, so try again.", 502);
  }
}
