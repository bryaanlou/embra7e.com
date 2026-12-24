import fs from "fs";
import path from "path";

const dataFile = path.join(process.cwd(), "content/glasspads.json");

export type GlassPad = {
  id: string;
  name: string;
  brand?: string;
  /** -100 (slowest) to 100 (fastest) */
  speed: number;
  /** -100 (smoothest) to 100 (most textured) */
  texture: number;
  /** Path under /public */
  image?: string;
  note?: string;
  /** Slug of an article in content/articles */
  review?: string;
  /** Product page */
  link?: string;
};

export function getGlassPads(): GlassPad[] {
  return JSON.parse(fs.readFileSync(dataFile, "utf-8"));
}

export function saveGlassPads(pads: GlassPad[]) {
  fs.writeFileSync(dataFile, JSON.stringify(pads, null, 2) + "\n");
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
  if (image && !image.startsWith("/media/")) {
    throw new Error("Image must be under /media/");
  }
  if (link && !/^https?:\/\/\S+$/.test(link)) {
    throw new Error("Product link must start with http:// or https://");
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

/**
 * The editor writes to the working tree, so its endpoints only exist in
 * `next dev`, and only for requests coming from the site itself.
 */
export function isEditorRequest(request: Request): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
