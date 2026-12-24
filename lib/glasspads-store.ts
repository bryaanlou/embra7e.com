import fs from "fs";
import path from "path";
import { list, put } from "@vercel/blob";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { getCommittedPads, type GlassPad } from "@/lib/glasspads";

/**
 * Every publish writes a new immutable JSON file, so nothing is overwritten
 * and older versions can be restored. Ids count down over time: Blob lists
 * in lexicographic order, which puts the newest version first.
 *
 * Without a connected Blob store, `next dev` uses local files instead, and
 * production serves the committed copy read-only.
 */
const VERSION_PREFIX = "glasspads/versions/";
const IMAGE_PREFIX = "glasspads/images/";
const ID_CEILING = 9_999_999_999_999;
const CACHE_TAG = "glasspads";

/** Version id meaning "the copy committed to the repo". */
export const COMMITTED = "";

const DEV_VERSIONS = path.join(process.cwd(), ".glasspads");
const DEV_IMAGES = path.join(process.cwd(), "public/media/dev");

export type Version = { id: string; publishedAt: number };

const hasBlob = () =>
  Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const isDev = process.env.NODE_ENV === "development";

export const canPublish = () => hasBlob() || isDev;

const toVersion = (filename: string): Version => {
  const id = path.basename(filename, ".json");
  return { id, publishedAt: ID_CEILING - Number(id) };
};

/** Newest first. */
export async function listVersions(limit = 20): Promise<Version[]> {
  if (hasBlob()) {
    const { blobs } = await list({ prefix: VERSION_PREFIX, limit });
    return blobs.map((b) => toVersion(b.pathname));
  }
  if (isDev && fs.existsSync(DEV_VERSIONS)) {
    return fs.readdirSync(DEV_VERSIONS).sort().slice(0, limit).map(toVersion);
  }
  return [];
}

export async function readVersion(id: string): Promise<GlassPad[]> {
  if (id === COMMITTED) return getCommittedPads();
  if (!/^\d{13}$/.test(id)) throw new Error("Unknown version");
  if (!hasBlob()) {
    return JSON.parse(
      fs.readFileSync(path.join(DEV_VERSIONS, `${id}.json`), "utf-8"),
    );
  }
  const { blobs } = await list({
    prefix: `${VERSION_PREFIX}${id}.json`,
    limit: 1,
  });
  if (!blobs[0]) throw new Error("Unknown version");
  const res = await fetch(blobs[0].url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Couldn't read version (${res.status})`);
  return res.json();
}

export async function readLatest(): Promise<{ id: string; pads: GlassPad[] }> {
  const [latest] = await listVersions(1);
  const id = latest?.id ?? COMMITTED;
  return { id, pads: await readVersion(id) };
}

export async function publish(pads: GlassPad[]): Promise<Version> {
  const id = String(ID_CEILING - Date.now());
  const body = JSON.stringify(pads, null, 2) + "\n";
  if (hasBlob()) {
    await put(`${VERSION_PREFIX}${id}.json`, body, {
      access: "public",
      contentType: "application/json",
    });
    revalidateTag(CACHE_TAG, { expire: 0 });
  } else {
    fs.mkdirSync(DEV_VERSIONS, { recursive: true });
    fs.writeFileSync(path.join(DEV_VERSIONS, `${id}.json`), body);
  }
  revalidatePath("/glasspads");
  return toVersion(id);
}

export async function saveImage(name: string, file: File): Promise<string> {
  if (hasBlob()) {
    const { url } = await put(`${IMAGE_PREFIX}${name}.jpg`, file, {
      access: "public",
      contentType: "image/jpeg",
      addRandomSuffix: true,
    });
    return url;
  }
  const filename = `${name}-${Date.now().toString(36)}.jpg`;
  fs.mkdirSync(DEV_IMAGES, { recursive: true });
  fs.writeFileSync(
    path.join(DEV_IMAGES, filename),
    Buffer.from(await file.arrayBuffer()),
  );
  return `/media/dev/${filename}`;
}

const readLatestCached = unstable_cache(
  async () => (await readLatest()).pads,
  ["glasspads-latest"],
  { tags: [CACHE_TAG], revalidate: 86_400 },
);

/** Pads for the public page. */
export async function getPublishedPads(): Promise<GlassPad[]> {
  if (!hasBlob()) return (await readLatest()).pads;
  try {
    return await readLatestCached();
  } catch (error) {
    // A storage outage must not fail the build. At runtime, rethrow so the
    // last good page keeps being served.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn("Glasspads: storage unavailable, using committed copy", error);
      return getCommittedPads();
    }
    throw error;
  }
}
