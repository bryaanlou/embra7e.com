import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";

/** The one GitHub account allowed to edit. Numeric ids survive renames. */
const EDITOR_GITHUB_ID = 16978043;

const SESSION_SECONDS = 60 * 60 * 24 * 30;
const SESSION_COOKIE = "__Host-editor";
export const OAUTH_COOKIE = "__Host-editor-oauth";

export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

export function getGitHubApp() {
  const clientId = process.env.EDITOR_GITHUB_CLIENT_ID;
  const clientSecret = process.env.EDITOR_GITHUB_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

// Keyed off the GitHub secret, so rotating it also signs everyone out.
function sign(payload: string, clientSecret: string): string {
  const key = createHash("sha256")
    .update(`editor-session:${clientSecret}`)
    .digest();
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Start a session if this is the allowed account. */
export async function startSession(githubId: unknown): Promise<boolean> {
  const app = getGitHubApp();
  if (!app || githubId !== EDITOR_GITHUB_ID) return false;
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `${EDITOR_GITHUB_ID}.${expires}`;
  (await cookies()).set(
    SESSION_COOKIE,
    `${payload}.${sign(payload, app.clientSecret)}`,
    { ...cookieOptions, maxAge: SESSION_SECONDS },
  );
  return true;
}

export async function endSession() {
  (await cookies()).set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

/** `next dev` without GitHub keys: no sign-in, but only from this computer. */
async function isLocalDev(): Promise<boolean> {
  if (process.env.NODE_ENV !== "development" || getGitHubApp()) return false;
  const host = (await headers()).get("host") ?? "";
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
}

export async function isEditor(): Promise<boolean> {
  if (await isLocalDev()) return true;
  const app = getGitHubApp();
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!app || !value) return false;
  const [id, expires, signature, ...rest] = value.split(".");
  if (!id || !expires || !signature || rest.length > 0) return false;
  return (
    safeEqual(signature, sign(`${id}.${expires}`, app.clientSecret)) &&
    id === String(EDITOR_GITHUB_ID) &&
    Number(expires) > Date.now() / 1000
  );
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Guard for endpoints that change something. Returns a response to reject. */
export async function rejectNonEditor(
  request: Request,
): Promise<Response | undefined> {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!(await isEditor())) {
    return Response.json({ error: "Signed out. Sign in again." }, { status: 401 });
  }
}
