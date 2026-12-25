import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, getGitHubApp, OAUTH_COOKIE } from "@/lib/editor-auth";

/** Send the browser to GitHub. No scopes: only the account id is needed. */
export async function GET(request: NextRequest) {
  const app = getGitHubApp();
  if (!app) {
    return NextResponse.redirect(
      new URL("/glasspads/edit?error=setup", request.nextUrl.origin),
    );
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}`, {
    ...cookieOptions,
    maxAge: 600,
  });

  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: app.clientId,
    redirect_uri: `${request.nextUrl.origin}/api/editor/callback`,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    allow_signup: "false",
  }).toString();
  return NextResponse.redirect(url);
}
