import fs from "fs";
import path from "path";

export type GlassPad = {
  id: string;
  name: string;
  brand?: string;
  /** -100 (slowest) to 100 (fastest) */
  speed: number;
  /** -100 (smoothest) to 100 (most textured) */
  texture: number;
  /** Path under /public, or a Blob URL for images uploaded in the editor */
  image?: string;
  note?: string;
  /** Slug of an article in content/articles */
  review?: string;
  /** Product page */
  link?: string;
};

const IMAGE_PATTERN =
  /^(\/media\/[^?#]+|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/glasspads\/images\/[^?#]+)$/i;

/** The copy committed to the repo: the starting point and build fallback. */
export function getCommittedPads(): GlassPad[] {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "content/glasspads.json"), "utf-8"),
  );
}

function parsePad(input: unknown): GlassPad {
  if (typeof input !== "object" || input === null) {
    throw new Error("Invalid pad");
  }
  const raw = input as Record<string, unknown>;
  const text = (key: string) => {
    const value = raw[key];
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  };
  const score = (key: string) => {
    const value = raw[key];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`${key} must be a number`);
    }
    return Math.max(-100, Math.min(100, Math.round(value)));
  };

  const id = text("id");
  const name = text("name");
  const image = text("image");
  const link = text("link");
  if (!id) throw new Error("Missing id");
  if (!name) throw new Error("Every pad needs a name");
  if (image && !IMAGE_PATTERN.test(image)) {
    throw new Error(`${name}: unsupported image location`);
  }
  if (link && !/^https?:\/\/\S+$/.test(link)) {
    throw new Error(`${name}: product link must start with http:// or https://`);
  }

  // Undefined fields are dropped by JSON.stringify.
  return {
    id,
    name,
    brand: text("brand"),
    speed: score("speed"),
    texture: score("texture"),
    image,
    note: text("note"),
    review: text("review"),
    link,
  };
}

/** Validate a list from the editor. Throws with a user-readable message. */
export function parseGlassPads(input: unknown): GlassPad[] {
  if (!Array.isArray(input)) throw new Error("Expected a list of pads");
  const pads = input.map(parsePad);
  if (new Set(pads.map((p) => p.id)).size !== pads.length) {
    throw new Error("Duplicate pad id");
  }
  return pads;
}
