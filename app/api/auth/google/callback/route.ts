import crypto from "crypto";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { setSessionCookie } from "@/lib/auth-server";
import { getPlayerStats } from "@/lib/redis";
import { ensureDbInitialized, turso } from "@/lib/turso";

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

function sanitizeReturnTo(raw: string | undefined): string {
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

function redirectWithError(
  baseUrl: string,
  returnTo: string,
  errorCode: string,
): NextResponse {
  const target = new URL(returnTo, baseUrl);
  target.searchParams.set("auth_error", errorCode);
  return NextResponse.redirect(target.toString());
}

export async function GET(request: NextRequest) {
  await ensureDbInitialized();

  const baseUrl = resolveBaseUrl(request);
  const searchParams = request.nextUrl.searchParams;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("google_oauth_state")?.value;
  const codeVerifier = cookieStore.get("google_oauth_verifier")?.value;
  const returnTo = sanitizeReturnTo(
    cookieStore.get("google_oauth_return_to")?.value,
  );

  // Hapus semua cookie OAuth segera setelah dibaca
  cookieStore.delete("google_oauth_state");
  cookieStore.delete("google_oauth_verifier");
  cookieStore.delete("google_oauth_return_to");

  if (oauthError) {
    return redirectWithError(
      baseUrl,
      returnTo,
      oauthError === "access_denied" ? "cancelled" : "oauth_denied",
    );
  }

  // 1) CSRF & PKCE Verification
  if (!state || !savedState || state !== savedState || !codeVerifier) {
    return redirectWithError(baseUrl, returnTo, "state_mismatch");
  }

  if (!code) {
    return redirectWithError(baseUrl, returnTo, "missing_code");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    console.error("Google OAuth credentials missing on server.");
    return redirectWithError(baseUrl, returnTo, "server_config");
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  try {
    // 2) Exchange code + PKCE verifier for access token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: codeVerifier,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Gagal menukar OAuth code:", tokenData);
      return redirectWithError(baseUrl, returnTo, "token_exchange");
    }

    // 3) Fetch user details from Google userinfo API
    const userinfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      },
    );

    const userInfo = await userinfoRes.json();
    const sub = typeof userInfo?.sub === "string" ? userInfo.sub.trim() : "";
    const email =
      typeof userInfo?.email === "string" ? userInfo.email.trim().toLowerCase() : "";

    if (!userinfoRes.ok || !sub || !email) {
      console.error("Gagal mengambil profil Google:", userInfo);
      return redirectWithError(baseUrl, returnTo, "profile_failed");
    }

    // 4) Cari user berdasarkan google_sub terlebih dahulu (mencegah tabrakan akun)
    let username = "";
    const bySub = await turso.execute({
      sql: "SELECT username, email FROM users WHERE google_sub = :sub",
      args: { sub },
    });

    if (bySub.rows.length > 0) {
      username = String(bySub.rows[0].username);
      if (String(bySub.rows[0].email ?? "") !== email) {
        await turso.execute({
          sql: "UPDATE users SET email = :email WHERE google_sub = :sub",
          args: { email, sub },
        });
      }
    } else {
      // Sanitize username dari awalan email (maks 20 karakter, huruf/angka/underscore)
      const rawName = email.split("@")[0] || "";
      const sanitized =
        rawName.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 20) || "player";

      // Cek apakah ada akun legacy Google yang belum punya google_sub
      const legacyCheck = await turso.execute({
        sql: "SELECT username, password_hash, google_sub FROM users WHERE username = :username",
        args: { username: sanitized },
      });

      if (
        legacyCheck.rows.length > 0 &&
        legacyCheck.rows[0].password_hash === "oauth:google" &&
        !legacyCheck.rows[0].google_sub
      ) {
        username = String(legacyCheck.rows[0].username);
        await turso.execute({
          sql: "UPDATE users SET google_sub = :sub, email = :email WHERE username = :username",
          args: { sub, email, username },
        });
      } else {
        // Cari username unik untuk akun baru
        let candidate = sanitized;
        let created = false;

        for (let attempts = 0; attempts < 10 && !created; attempts++) {
          if (attempts === 1) {
            candidate = `${sanitized.slice(0, 17)}_gg`;
          } else if (attempts > 1) {
            const rand = Math.floor(10 + Math.random() * 90);
            candidate = `${sanitized.slice(0, 17)}_${rand}`;
          }

          const existing = await turso.execute({
            sql: "SELECT username FROM users WHERE username = :username",
            args: { username: candidate },
          });

          if (existing.rows.length === 0) {
            const now = Date.now();
            await turso.execute({
              sql: "INSERT INTO users (username, password_hash, salt, created_at, google_sub, email) VALUES (:username, 'oauth:google', 'oauth', :now, :sub, :email)",
              args: { username: candidate, now, sub, email },
            });
            username = candidate;
            created = true;
          }
        }

        if (!created) {
          return redirectWithError(baseUrl, returnTo, "username_collision");
        }
      }
    }

    // 5) Inisialisasi statistik pemain di DB
    await getPlayerStats(username);

    // 6) Buat sesi baru
    const token = crypto.randomUUID();
    const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 hari
    await turso.execute({
      sql: "INSERT INTO sessions (token, username, expires_at) VALUES (:token, :username, :expiresAt)",
      args: { token, username, expiresAt },
    });

    await setSessionCookie(token);

    // 7) Arahkan kembali ke halaman asal (returnTo)
    return NextResponse.redirect(new URL(returnTo, baseUrl).toString());
  } catch (err) {
    console.error("Proses Google Callback gagal:", err);
    return redirectWithError(baseUrl, returnTo, "server_error");
  }
}
