"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowSquareOut, Check, Copy, WarningCircle, X } from "@phosphor-icons/react";
import {
  detectInAppBrowser,
  getAndroidChromeIntentUrl,
  type InAppBrowserInfo,
} from "@/lib/in-app-browser";

interface AuthModalProps {
  open: boolean;
  uiLang: "id" | "en";
  authType: "login" | "register";
  authUsername: string;
  authPassword: string;
  authError: string | null;
  authLoading: boolean;
  returnTo?: string;
  onUsernameChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSwitchType: (type: "login" | "register") => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export default function AuthModal({
  open,
  uiLang,
  authType,
  authUsername,
  authPassword,
  authError,
  authLoading,
  returnTo,
  onUsernameChange,
  onPasswordChange,
  onSwitchType,
  onSubmit,
  onClose,
}: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [iabInfo, setIabInfo] = useState<InAppBrowserInfo>({
    isInApp: false,
    appName: null,
    os: "other",
  });
  const [currentUrl, setCurrentUrl] = useState("");
  const [resolvedReturnTo, setResolvedReturnTo] = useState(returnTo || "/");
  const [showIabHelp, setShowIabHelp] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setIabInfo(detectInAppBrowser());
    if (typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
      setResolvedReturnTo(
        returnTo || `${window.location.pathname}${window.location.search}` || "/",
      );
    }
  }, [returnTo, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setShowIabHelp(false);
      setCopiedLink(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      onClose();
    };
    dialog.addEventListener("close", handleNativeClose);

    // Fallback for browsers without <dialog closedby="any"> support (e.g. Safari/WebView)
    const handleBackdropClick = (event: MouseEvent) => {
      if ("closedBy" in HTMLDialogElement.prototype) return;
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isDialogContent) {
        dialog.close();
      }
    };
    dialog.addEventListener("click", handleBackdropClick);

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      dialog.removeEventListener("click", handleBackdropClick);
    };
  }, [onClose]);

  const isEn = uiLang === "en";
  const googleAuthHref = `/api/auth/google?returnTo=${encodeURIComponent(resolvedReturnTo)}`;

  async function handleCopyUrl() {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors in restricted WebViews
    }
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="auth-modal-title"
      className="modern-dialog w-[calc(100vw-2rem)] max-w-[400px]"
    >
      <div className="relative w-full rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-charcoal-text shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="auth-modal-title" className="text-xl font-black tracking-tight">
            {authType === "login"
              ? isEn
                ? "Sign in"
                : "Masuk"
              : isEn
                ? "Create account"
                : "Daftar akun"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? "Close" : "Tutup"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-warm-gray text-charcoal-text transition hover:bg-light-beige cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-3.5 py-2.5 text-xs font-bold text-burnt-orange"
          >
            {authError}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="auth-username" className="text-xs font-bold text-charcoal-text/80">
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              value={authUsername}
              onChange={(e) => onUsernameChange(e.target.value)}
              className="pd-input bg-pure-white text-sm font-semibold"
              maxLength={20}
              required
              autoComplete="username"
              placeholder={isEn ? "Letters, numbers, underscore" : "Huruf, angka, underscore"}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-password" className="text-xs font-bold text-charcoal-text/80">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              value={authPassword}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="pd-input bg-pure-white text-sm font-semibold"
              required
              autoComplete={authType === "register" ? "new-password" : "current-password"}
              placeholder={
                authType === "register"
                  ? isEn
                    ? "Min. 8 chars (letters & numbers)"
                    : "Min. 8 karakter (huruf & angka)"
                  : isEn
                    ? "Enter password"
                    : "Masukkan password"
              }
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="mt-1 w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
          >
            {authLoading
              ? isEn
                ? "Processing..."
                : "Memproses..."
              : authType === "login"
                ? isEn
                  ? "Sign in"
                  : "Masuk"
                : isEn
                  ? "Sign up"
                  : "Daftar"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3" aria-hidden="true">
          <div className="h-px flex-1 bg-warm-gray" />
          <span className="text-xs font-semibold text-medium-gray">
            {isEn ? "or" : "atau"}
          </span>
          <div className="h-px flex-1 bg-warm-gray" />
        </div>

        <a
          href={googleAuthHref}
          onClick={(e) => {
            if (iabInfo.isInApp) {
              e.preventDefault();
              setShowIabHelp(true);
            }
          }}
          className="flex w-full items-center justify-center gap-2.5 rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-2.5 text-sm font-bold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span>{isEn ? "Continue with Google" : "Lanjut dengan Google"}</span>
        </a>

        {showIabHelp && (
          <div
            role="status"
            className="mt-3 flex flex-col gap-2.5 rounded-xl border border-charcoal-text/30 bg-light-beige p-3.5 text-xs text-charcoal-text"
          >
            <div className="flex items-start gap-2 font-bold leading-snug">
              <WarningCircle size={16} weight="bold" className="mt-0.5 shrink-0 text-burnt-orange" />
              <span>
                {isEn
                  ? `Google blocks sign-in inside ${iabInfo.appName || "this app"}'s built-in browser.`
                  : `Google memblokir login di dalam browser bawaan ${iabInfo.appName || "aplikasi ini"}.`}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {iabInfo.os === "android" && currentUrl && (
                <a
                  href={getAndroidChromeIntentUrl(currentUrl)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-charcoal-text bg-lime-accent px-3 py-2 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep"
                >
                  <ArrowSquareOut size={14} weight="bold" />
                  <span>{isEn ? "Open in Chrome" : "Buka di Chrome"}</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-charcoal-text bg-pure-white px-3 py-2 text-xs font-extrabold text-charcoal-text transition hover:bg-warm-cream cursor-pointer"
              >
                {copiedLink ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}
                <span>
                  {copiedLink
                    ? isEn
                      ? "Copied!"
                      : "Tersalin!"
                    : isEn
                      ? "Copy Link"
                      : "Salin Link"}
                </span>
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-medium-gray">
              {isEn
                ? "Or tap ••• at the top right and choose \"Open in browser\". Username & password login still works right here."
                : "Atau ketuk ••• di kanan atas lalu pilih \"Buka di browser\". Login username & password di atas tetap bisa langsung dipakai."}
            </p>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-medium-gray">
          {authType === "login" ? (
            <>
              {isEn ? "No account yet?" : "Belum punya akun?"}{" "}
              <button
                type="button"
                onClick={() => onSwitchType("register")}
                className="font-bold text-charcoal-text underline underline-offset-2 hover:text-burnt-orange cursor-pointer"
              >
                {isEn ? "Sign up" : "Daftar"}
              </button>
            </>
          ) : (
            <>
              {isEn ? "Already have an account?" : "Sudah punya akun?"}{" "}
              <button
                type="button"
                onClick={() => onSwitchType("login")}
                className="font-bold text-charcoal-text underline underline-offset-2 hover:text-burnt-orange cursor-pointer"
              >
                {isEn ? "Sign in" : "Masuk"}
              </button>
            </>
          )}
        </p>
      </div>
    </dialog>
  );
}
