import crypto from "crypto";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function resolveBaseUrl(request: NextRequest): string {
  const host = request.headers.get("host") || "localhost:3000";
  if (host.includes("localhost") || host.startsWith("127.0.0.1")) {
    return `http://${host}`;
  }
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/$/, "");
  }
  return `https://${host}`;
}

function sanitizeReturnTo(raw: string | null): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("://")
  ) {
    return trimmed;
  }
  return "/";
}

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "GOOGLE_CLIENT_ID belum dikonfigurasi di environment variables." },
      { status: 500 },
    );
  }

  // Buat state acak untuk mencegah CSRF & PKCE verifier untuk keamanan OAuth code exchange
  const state = crypto.randomBytes(16).toString("hex");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  const returnTo = sanitizeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 5, // 5 menit
    path: "/",
    sameSite: "lax" as const,
  };

  // Simpan state, verifier, dan returnTo di HttpOnly Cookie
  const cookieStore = await cookies();
  cookieStore.set("google_oauth_state", state, cookieOptions);
  cookieStore.set("google_oauth_verifier", codeVerifier, cookieOptions);
  cookieStore.set("google_oauth_return_to", returnTo, cookieOptions);

  const baseUrl = resolveBaseUrl(request);
  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  // URL Google OAuth Authorization
  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid profile email");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("code_challenge", codeChallenge);
  googleAuthUrl.searchParams.set("code_challenge_method", "S256");
  googleAuthUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(googleAuthUrl.toString());
}
