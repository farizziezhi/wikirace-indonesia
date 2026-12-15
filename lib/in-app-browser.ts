/**
 * Helper deteksi In-App Browser (Instagram, TikTok, Facebook, LINE, dll.)
 * untuk menangani pembatasan WebView (misalnya blokir Google OAuth 403 disallowed_useragent)
 * dan menyediakan aksi buka di browser eksternal.
 */

export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
  os: "android" | "ios" | "other";
}

const IN_APP_PATTERNS: Array<{ pattern: RegExp; appName: string }> = [
  { pattern: /Instagram/i, appName: "Instagram" },
  { pattern: /Threads/i, appName: "Threads" },
  { pattern: /FBAN|FBAV|FB_IAB/i, appName: "Facebook" },
  { pattern: /BytedanceWebview|musical_ly|TikTok/i, appName: "TikTok" },
  { pattern: /Line\//i, appName: "LINE" },
  { pattern: /Twitter/i, appName: "X/Twitter" },
  { pattern: /LinkedInApp/i, appName: "LinkedIn" },
];

export function detectInAppBrowser(ua?: string): InAppBrowserInfo {
  const userAgent =
    typeof ua === "string"
      ? ua
      : typeof navigator !== "undefined"
        ? navigator.userAgent || ""
        : "";

  if (!userAgent) {
    return { isInApp: false, appName: null, os: "other" };
  }

  const os: InAppBrowserInfo["os"] = /android/i.test(userAgent)
    ? "android"
    : /iphone|ipad|ipod/i.test(userAgent)
      ? "ios"
      : "other";

  for (const entry of IN_APP_PATTERNS) {
    if (entry.pattern.test(userAgent)) {
      return { isInApp: true, appName: entry.appName, os };
    }
  }

  return { isInApp: false, appName: null, os };
}

/**
 * Mengubah URL https://... menjadi Android Chrome Intent URI
 * agar pengguna di In-App Browser Android bisa langsung membuka halaman di Chrome.
 */
export function getAndroidChromeIntentUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const scheme = parsed.protocol.replace(":", "") || "https";
    const pathAndQuery = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    return `intent://${pathAndQuery}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  } catch {
    return url;
  }
}
