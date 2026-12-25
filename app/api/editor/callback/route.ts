import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  cookieOptions,
  getGitHubApp,
  OAUTH_COOKIE,
  safeEqual,
  startSession,
} from "@/lib/editor-auth";

async function fetchGitHubId(
  app: { clientId: string; clientSecret: string },
  params: { code: string; code_verifier: string; redirect_uri: string },
): Promise<unknown> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      client_id: app.clientId,
      client_secret: app.clientSecret,
      ...params,
    }),
    cache: "no-store",
  });
  const { access_token: token } = await tokenRes.json();
  if (typeof token !== "string") throw new Error("No access token");

  // The token is only used for this one request and never stored.
  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "glasspad-editor",
    },
    cache: "no-store",
  });
  if (!userRes.ok) throw new Error(`GitHub user request: ${userRes.status}`);
  return (await userRes.json()).id;
}

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const finish = (query = "") =>
    NextResponse.redirect(new URL(`/glasspads/edit${query}`, origin));

  const app = getGitHubApp();
  if (!app) return finish("?error=setup");

  const jar = await cookies();
  const [state, verifier] = (jar.get(OAUTH_COOKIE)?.value ?? "").split(".");
  jar.set(OAUTH_COOKIE, "", { ...cookieOptions, maxAge: 0 });

  const code = searchParams.get("code");
  if (
    !code ||
    !state ||
    !verifier ||
    !safeEqual(searchParams.get("state") ?? "", state)
  ) {
    return finish("?error=failed");
  }

  try {
    const id = await fetchGitHubId(app, {
      code,
      code_verifier: verifier,
      redirect_uri: `${origin}/api/editor/callback`,
    });
    return finish((await startSession(id)) ? "" : "?error=denied");
  } catch (error) {
    console.error("Editor sign-in failed", error);
    return finish("?error=failed");
  }
}
