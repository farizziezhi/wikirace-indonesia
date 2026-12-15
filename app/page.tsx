"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, CheckCircle, Fire, SignOut } from "@phosphor-icons/react";

import {
  getOrCreateClientId,
  getSavedUsername,
  saveUsername,
  getSavedLanguage,
  saveLanguage,
  savePlayerToken,
  getSavedUiLanguage,
} from "@/lib/client-id";
import { unlockRaceAudio } from "@/lib/race-audio";
import type { Room, WikiLanguage } from "@/lib/types";
import AudioToggleWidget from "@/components/AudioToggleWidget";
import LanguageToggle from "@/components/LanguageToggle";
import PlayerAvatar from "@/components/PlayerAvatar";
import type { SheetMode } from "@/components/home/ModeSheet";
import BelowFoldSections, {
  type DailyLeaderboardEntry,
  type DonatorEntry,
  type LeaderboardEntry,
} from "@/components/home/BelowFoldSections";
import {
  HeroGroundDetails,
  HeroHorizon,
  HeroSkyClouds,
} from "@/components/home/HeroScene";

const AuthModal = dynamic(() => import("@/components/home/AuthModal"), {
  ssr: false,
});
const ModeSheet = dynamic(() => import("@/components/home/ModeSheet"), {
  ssr: false,
});

const MAX_USERNAME_LENGTH = 20;

type ActionMode = "idle" | "creating" | "joining" | "matchmaking";

interface UserProfile {
  username: string;
  stats: {
    elo: number;
    games_played: number;
    wins: number;
    losses: number;
    equipped_avatar?: string;
    equipped_frame?: string;
  } | null;
}

interface DailyChallengeInfo {
  completed?: boolean;
  streak?: number;
  challenge?: {
    name: string;
    nameEn?: string;
    description?: string;
    descEn?: string;
    startArticle: string;
    endArticle: string;
  };
}

function getDailyResetCountdown(isEn: boolean): string {
  const now = new Date();
  // Daily challenge resets at 00:00 WIB (UTC+7)
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wibNow = new Date(now.getTime() + wibOffsetMs);
  const nextMidnightWib = Date.UTC(
    wibNow.getUTCFullYear(),
    wibNow.getUTCMonth(),
    wibNow.getUTCDate() + 1,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, nextMidnightWib - wibNow.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return isEn ? `Resets in ${hours}h ${minutes}m` : `Reset ${hours}j ${minutes}m lagi`;
}

export default function HomePage() {
  const router = useRouter();
  const clientIdRef = useRef<string>("");

  const [username, setUsername] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [language, setLanguage] = useState<WikiLanguage>("id");
  const [uiLang, setUiLang] = useState<"id" | "en">("en");
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>("idle");
  const [hydrated, setHydrated] = useState(false);
  const [invitedTo, setInvitedTo] = useState<string | null>(null);

  // Sheet & modal state
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);
  const [focusRoomCode, setFocusRoomCode] = useState(false);

  // Auth & data state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionChecking, setSessionChecking] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [dailyLeaderboard, setDailyLeaderboard] = useState<DailyLeaderboardEntry[]>([]);
  const [dailyLeaderboardLoading, setDailyLeaderboardLoading] = useState(true);
  const [dailyTotalPlayers, setDailyTotalPlayers] = useState(0);
  const [topDonators, setTopDonators] = useState<DonatorEntry[]>([]);
  const [dailyInfo, setDailyInfo] = useState<DailyChallengeInfo | null>(null);
  const [dailyLoading, setDailyLoading] = useState(true);
  const [resetText, setResetText] = useState<string>("");

  // Auth modal fields
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authType, setAuthType] = useState<"login" | "register">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const checkAuthSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth");
      const data = await res.json();
      if (res.ok && data.loggedIn) {
        setUser({ username: data.username, stats: data.stats });
      }
    } catch (err) {
      console.warn("Gagal mengecek sesi login:", err);
    } finally {
      setSessionChecking(false);
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      if (res.ok && data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
    } catch (err) {
      console.warn("Gagal memuat leaderboard:", err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const loadTopDonators = useCallback(async () => {
    try {
      const res = await fetch("/api/donators");
      if (res.ok) {
        const data = await res.json();
        setTopDonators(data.top || []);
      }
    } catch (err) {
      console.warn("Gagal memuat top donatur:", err);
    }
  }, []);

  const loadDailyChallenge = useCallback(async (lang: string) => {
    setDailyLoading(true);
    try {
      const res = await fetch(`/api/daily/challenge?lang=${lang}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setDailyInfo(data);
      }
    } catch (err) {
      console.warn("Gagal memuat tantangan harian:", err);
    } finally {
      setDailyLoading(false);
    }
  }, []);

  const loadDailyLeaderboard = useCallback(async (lang: string) => {
    setDailyLeaderboardLoading(true);
    try {
      const res = await fetch(`/api/daily/leaderboard?lang=${lang}`);
      const data = await res.json();
      if (res.ok && data.leaderboard) {
        setDailyLeaderboard(data.leaderboard);
        setDailyTotalPlayers(Number(data.totalPlayers ?? data.leaderboard.length));
      }
    } catch (err) {
      console.warn("Gagal memuat leaderboard harian:", err);
    } finally {
      setDailyLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    clientIdRef.current = getOrCreateClientId();

    const savedUiLang = getSavedUiLanguage();
    const initialLang = getSavedLanguage();
    setUsername(getSavedUsername());
    setLanguage(initialLang);
    setUiLang(savedUiLang);
    setHydrated(true);

    try {
      const url = new URL(window.location.href);
      const fromQuery = url.searchParams.get("room")?.trim().toUpperCase() ?? "";
      if (/^[A-Z0-9]{6}$/.test(fromQuery)) {
        setRoomCode(fromQuery);
        setInvitedTo(fromQuery);
        setSheetMode("invite");
      }

      const authErr = url.searchParams.get("auth_error");
      if (authErr) {
        const isEnAuth = savedUiLang === "en";
        const authErrMap: Record<string, string> = {
          cancelled: isEnAuth ? "Google sign-in was cancelled." : "Login Google dibatalkan.",
          oauth_denied: isEnAuth ? "Google sign-in was denied." : "Akses login Google ditolak.",
          state_mismatch: isEnAuth
            ? "Security session expired. Please try signing in again."
            : "Sesi keamanan kedaluwarsa. Silakan coba masuk lagi.",
          missing_code: isEnAuth ? "Google authorization code missing." : "Kode otorisasi Google tidak ditemukan.",
          token_exchange: isEnAuth
            ? "Could not verify Google login token. Please try again."
            : "Gagal memverifikasi token Google. Silakan coba lagi.",
          profile_failed: isEnAuth
            ? "Failed to read your Google profile."
            : "Gagal mengambil profil akun Google.",
          username_collision: isEnAuth
            ? "Could not allocate a unique username. Please sign up manually."
            : "Gagal menyiapkan username unik. Silakan daftar manual.",
          server_config: isEnAuth
            ? "Google login is not configured on the server."
            : "Login Google belum dikonfigurasi di server.",
          server_error: isEnAuth
            ? "Server error during Google sign-in. Please try again."
            : "Terjadi gangguan server saat login Google. Coba lagi.",
        };
        setToast(
          authErrMap[authErr] ??
            (isEnAuth ? "Google sign-in failed. Please try again." : "Login Google gagal. Silakan coba lagi."),
        );
        url.searchParams.delete("auth_error");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // ignore
    }

    try {
      const saved = window.sessionStorage.getItem("wikirace:toast");
      if (saved) {
        setToast(saved);
        window.sessionStorage.removeItem("wikirace:toast");
      }
    } catch {
      // ignore
    }

    const handleUiLangChange = (e: Event) => {
      setUiLang((e as CustomEvent).detail as "id" | "en");
    };
    window.addEventListener("uiLanguageChanged", handleUiLangChange);

    void checkAuthSession();
    void loadLeaderboard();
    void loadTopDonators();
    void loadDailyChallenge(initialLang);
    void loadDailyLeaderboard(initialLang);

    return () => {
      window.removeEventListener("uiLanguageChanged", handleUiLangChange);
    };
  }, [checkAuthSession, loadLeaderboard, loadTopDonators, loadDailyChallenge, loadDailyLeaderboard]);

  // Update daily reset countdown every minute
  useEffect(() => {
    const update = () => setResetText(getDailyResetCountdown(uiLang === "en"));
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, [uiLang]);

  // Sync username when user logs in
  useEffect(() => {
    if (user) {
      setUsername(user.username);
      saveUsername(user.username);
    }
  }, [user]);

  // Silently unlock audio on first user interaction
  useEffect(() => {
    if (!hydrated) return;
    function handleUnlock() {
      void unlockRaceAudio();
      window.removeEventListener("click", handleUnlock);
      window.removeEventListener("touchstart", handleUnlock);
    }
    window.addEventListener("click", handleUnlock);
    window.addEventListener("touchstart", handleUnlock);
    return () => {
      window.removeEventListener("click", handleUnlock);
      window.removeEventListener("touchstart", handleUnlock);
    };
  }, [hydrated]);

  // Reload daily challenge & daily leaderboard on language or session user change
  useEffect(() => {
    if (hydrated) {
      void loadDailyChallenge(language);
      void loadDailyLeaderboard(language);
    }
  }, [language, user, hydrated, loadDailyChallenge, loadDailyLeaderboard]);

  // Auto-dismiss toast after 5s
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(id);
  }, [toast]);

  function openAuth(type: "login" | "register") {
    setAuthType(type);
    setAuthUsername("");
    setAuthPassword("");
    setAuthError(null);
    setShowAuthModal(true);
  }

  function openSheet(next: SheetMode, focusCode = false) {
    setError(null);
    setFocusRoomCode(focusCode);
    setSheetMode(next);
  }

  function closeSheet() {
    setSheetMode(null);
    setError(null);
    setFocusRoomCode(false);
    if (invitedTo) {
      setInvitedTo(null);
      setRoomCode("");
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    if (authType === "register") {
      if (authPassword.length < 8) {
        setAuthError("Password minimal harus 8 karakter.");
        setAuthLoading(false);
        return;
      }
      if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(authPassword)) {
        setAuthError("Password harus mengandung minimal satu huruf dan satu angka.");
        setAuthLoading(false);
        return;
      }
    }

    try {
      const res = await fetch(`/api/auth?action=${authType}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authUsername,
          password: authPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "Terjadi kesalahan. Coba lagi.");
        setAuthLoading(false);
        return;
      }

      setUser({ username: data.username, stats: data.stats });
      setShowAuthModal(false);
      void loadLeaderboard();
    } catch {
      setAuthError("Gagal terhubung ke server. Periksa koneksi internet.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth?action=logout", { method: "POST" });
    } catch {
      // ignore
    }
    setUser(null);
    setUsername("");
    void loadLeaderboard();
  }

  function validateUsername(): string | null {
    const trimmed = username.trim();
    if (!trimmed) return uiLang === "en" ? "Name cannot be empty." : "Nama tidak boleh kosong.";
    if (trimmed.length > MAX_USERNAME_LENGTH) {
      return uiLang === "en"
        ? `Name must be at most ${MAX_USERNAME_LENGTH} characters.`
        : `Nama maksimal ${MAX_USERNAME_LENGTH} karakter.`;
    }
    return null;
  }

  async function handleCreate() {
    setError(null);
    const usernameError = validateUsername();
    if (usernameError) {
      setError(usernameError);
      return;
    }

    const trimmedUsername = username.trim();
    saveUsername(trimmedUsername);
    setActionMode("creating");

    try {
      const res = await fetch("/api/room/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: trimmedUsername,
          clientId: clientIdRef.current,
          language,
        }),
      });

      const data: { roomId?: string; room?: Room; error?: string; playerToken?: string } =
        await res.json();

      if (!res.ok || !data.roomId) {
        setError(data.error ?? "Gagal membuat room. Coba lagi.");
        setActionMode("idle");
        return;
      }

      if (data.playerToken) {
        savePlayerToken(data.roomId, data.playerToken);
      }

      router.push(`/room/${data.roomId}`);
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi internet.");
      setActionMode("idle");
    }
  }

  async function handleSolo() {
    setError(null);
    const usernameError = validateUsername();
    if (usernameError) {
      setError(usernameError);
      return;
    }

    const trimmedUsername = username.trim();
    saveUsername(trimmedUsername);
    router.push(`/solo?lang=${language}`);
  }

  async function handleJoin() {
    setError(null);
    const usernameError = validateUsername();
    if (usernameError) {
      setError(usernameError);
      return;
    }

    const trimmedRoomId = roomCode.trim().toUpperCase();
    if (!trimmedRoomId) {
      setError(uiLang === "en" ? "Enter a room code." : "Masukkan kode room.");
      return;
    }
    if (trimmedRoomId.length !== 6) {
      setError(uiLang === "en" ? "Room code must be 6 characters." : "Kode room harus 6 karakter.");
      return;
    }

    const trimmedUsername = username.trim();
    saveUsername(trimmedUsername);
    setActionMode("joining");

    try {
      const res = await fetch("/api/room/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: trimmedRoomId,
          username: trimmedUsername,
          clientId: clientIdRef.current,
        }),
      });

      const data: { room?: Room; error?: string; playerToken?: string } = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Gagal bergabung ke room.");
        setActionMode("idle");
        return;
      }

      if (data.playerToken) {
        savePlayerToken(trimmedRoomId, data.playerToken);
      }

      router.push(`/room/${trimmedRoomId}`);
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi internet.");
      setActionMode("idle");
    }
  }

  async function handleMatchmaking() {
    setError(null);
    if (!user) {
      setSheetMode(null);
      openAuth("login");
      return;
    }

    setActionMode("matchmaking");

    try {
      const res = await fetch("/api/room/matchmaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          language,
        }),
      });

      const data: { roomId?: string; error?: string } = await res.json();

      if (!res.ok || !data.roomId) {
        setError(data.error ?? "Gagal mencocokkan lawan. Coba lagi.");
        setActionMode("idle");
        return;
      }

      router.push(`/room/${data.roomId}`);
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi internet.");
      setActionMode("idle");
    }
  }

  function handleLanguageChange(nextLang: WikiLanguage) {
    setLanguage(nextLang);
    saveLanguage(nextLang);
  }

  const busy = actionMode !== "idle" || !hydrated || sessionChecking;
  const isEn = uiLang === "en";
  const dailyChallenge = dailyInfo?.challenge;
  const dailyHref = dailyChallenge
    ? `/solo/play?start=${encodeURIComponent(dailyChallenge.startArticle)}&end=${encodeURIComponent(dailyChallenge.endArticle)}&mode=time-attack&lang=${language}&daily=true`
    : null;

  return (
    <main className="flex flex-1 flex-col bg-warm-cream">
      {/* ===== Transient session toast (only when present) ===== */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-4 z-50 mx-auto max-w-[420px] px-4 pointer-events-none"
        >
          <div className="flex items-center justify-center gap-2 rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white px-4 py-2.5 text-center text-xs font-extrabold text-charcoal-text shadow-lg">
            <CheckCircle size={16} weight="fill" className="shrink-0 text-charcoal-text" />
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* ===== FULL-BLEED SCENIC HERO (Hopdown-style Sky -> Horizon -> Ground) ===== */}
      <div className="w-full border-b-4 border-charcoal-deep">
        {/* --- Sky Zone --- */}
        <div className="hero-sky-bg relative w-full overflow-hidden">
          <HeroSkyClouds />

          {/* Top Bar */}
          <header className="relative z-10 mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
            <Link href="/" className="flex min-w-0 items-center gap-2 text-charcoal-text">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-charcoal-deep bg-charcoal-text text-base font-black text-lime-accent shadow-[0_2px_0_#111112]"
                aria-hidden="true"
              >
                W
              </span>
              <span className="truncate text-sm font-black uppercase tracking-[0.14em] sm:text-base">
                <span className="sm:hidden">WikiRace</span>
                <span className="hidden sm:inline">WikiRace Indonesia</span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/guide"
                className="hidden rounded-full border-2 border-charcoal-text/80 bg-pure-white/90 px-3 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-pure-white md:inline-flex"
              >
                {isEn ? "Guide" : "Panduan"}
              </Link>
              <Link
                href="/blog"
                className="hidden rounded-full border-2 border-charcoal-text/80 bg-pure-white/90 px-3 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-pure-white md:inline-flex"
              >
                Blog
              </Link>
              <AudioToggleWidget />
              <LanguageToggle onChange={setUiLang} />

              {hydrated &&
                (sessionChecking ? (
                  <div className="h-9 w-20 animate-pulse rounded-full bg-pure-white/70" />
                ) : user ? (
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/profile/${user.username}`}
                      className="flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white py-1 pl-1 pr-3 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige"
                    >
                      <PlayerAvatar
                        username={user.username}
                        avatarId={user.stats?.equipped_avatar}
                        frameId={user.stats?.equipped_frame}
                        size="xs"
                        fallbackBgClass="bg-lime-accent text-charcoal-text"
                      />
                      <span className="hidden max-w-[90px] truncate sm:inline">{user.username}</span>
                      <span className="rounded-full bg-light-beige px-1.5 py-0.5 font-mono text-[11px] font-black tabular-nums">
                        {user.stats?.elo ?? 1200}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      aria-label={isEn ? "Log out" : "Keluar"}
                      title={isEn ? "Log out" : "Keluar"}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-charcoal-text bg-pure-white text-charcoal-text transition hover:bg-burnt-orange hover:text-warm-cream cursor-pointer"
                    >
                      <SignOut size={15} weight="bold" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuth("login")}
                    className="rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
                  >
                    {isEn ? "Sign in" : "Masuk"}
                  </button>
                ))}
            </div>
          </header>

          {/* Hero Wordmark + Tagline + Daily Event Pill */}
          <div className="relative z-10 mx-auto flex w-full max-w-[560px] flex-col items-center px-4 pt-4 pb-4 text-center sm:px-6 sm:pt-8 sm:pb-6">
            <h1 className="text-[32px] font-black leading-[1.06] tracking-[-0.03em] text-charcoal-text drop-shadow-[0_2px_0_rgba(255,255,255,0.8)] sm:text-5xl">
              {isEn ? "Jump from " : "Lompat dari "}
              <span className="inline-block rounded-lg border-2 border-charcoal-text bg-pure-white px-2.5 py-0.5 shadow-[0_3px_0_#282C20]">
                {isEn ? "Article A" : "Artikel A"}
              </span>{" "}
              {isEn ? "to " : "ke "}
              <span className="inline-block rounded-lg border-2 border-charcoal-deep bg-charcoal-text px-2.5 py-0.5 text-lime-accent shadow-[0_3px_0_#111112]">
                {isEn ? "Article B" : "Artikel B"}
              </span>
              .
            </h1>

            <p className="mt-4 inline-flex items-center rounded-full border border-warm-gray bg-pure-white/95 px-4 py-1.5 text-xs font-extrabold text-charcoal-text shadow-xs sm:text-sm">
              {isEn
                ? "Real-time Wikipedia speedrun. Fastest path wins."
                : "Balapan speedrun Wikipedia realtime. Tercepat menang."}
            </p>

            {/* Daily countdown + streak badge (Hopdown orange event pill) */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-deep bg-burnt-orange px-3.5 py-1 text-xs font-black text-pure-white shadow-[0_2px_0_#111112]">
                <Fire size={14} weight="fill" className="text-lime-accent" />
                <span>{resetText || (isEn ? "Daily Challenge" : "Tantangan Harian")}</span>
                {user && (dailyInfo?.streak ?? 0) > 0 && (
                  <span className="ml-1 rounded-full bg-charcoal-deep px-1.5 py-0.5 text-[11px] font-black text-lime-accent">
                    {dailyInfo?.streak}d
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Rolling Horizon SVG (Hills, Books, Flags A -> B, Runner Mascot, Globe) */}
          <HeroHorizon avatarId={user?.stats?.equipped_avatar} />
        </div>

        {/* --- Ground Zone (Textured Arena holding the stacked pill CTAs) --- */}
        <section className="hero-ground-bg relative w-full px-4 pt-7 pb-10 sm:px-6 sm:pt-10 sm:pb-14">
          <HeroGroundDetails />

          <div className="relative z-10 mx-auto flex w-full max-w-[360px] flex-col items-center">
            {/* Today's route chip (fixed min-height prevents CLS when dailyChallenge resolves) */}
            <div className="mb-4 flex min-h-[34px] max-w-full items-center justify-center">
              {dailyChallenge && (
                <div className="flex max-w-full items-center gap-2 rounded-full border border-warm-cream/20 bg-charcoal-deep/75 px-3.5 py-1.5 text-xs font-bold text-warm-cream">
                  <span className="max-w-[130px] truncate sm:max-w-[160px]">
                    {dailyChallenge.startArticle.replace(/_/g, " ")}
                  </span>
                  <ArrowRight size={13} weight="bold" className="shrink-0 text-lime-accent" />
                  <span className="max-w-[130px] truncate text-lime-accent sm:max-w-[160px]">
                    {dailyChallenge.endArticle.replace(/_/g, " ")}
                  </span>
                </div>
              )}
            </div>

            {/* Stacked Mode Buttons */}
            <div className="flex w-full flex-col gap-3">
              {/* Primary CTA: Daily Challenge */}
              {dailyHref ? (
                <Link
                  href={dailyHref}
                  className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-charcoal-deep bg-lime-accent px-6 py-3.5 text-[15px] font-black text-charcoal-text shadow-[0_5px_0_#111112] transition hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#111112]"
                >
                  {dailyInfo?.completed && <CheckCircle size={18} weight="bold" />}
                  <span>
                    {dailyInfo?.completed
                      ? isEn
                        ? "Daily Completed — Replay"
                        : "Harian Selesai — Main Lagi"
                      : isEn
                        ? "Play Today's Challenge"
                        : "Main Tantangan Harian"}
                  </span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => openSheet("solo")}
                  disabled={dailyLoading}
                  className="w-full rounded-full border-2 border-charcoal-deep bg-lime-accent px-6 py-3.5 text-[15px] font-black text-charcoal-text shadow-[0_5px_0_#111112] transition hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#111112] disabled:opacity-60 cursor-pointer"
                >
                  {dailyLoading
                    ? isEn
                      ? "Loading today's challenge..."
                      : "Memuat tantangan harian..."
                    : isEn
                      ? "Play Today's Challenge"
                      : "Main Tantangan Harian"}
                </button>
              )}

              {/* Secondary: Ranked */}
              <button
                type="button"
                onClick={() => openSheet("ranked")}
                disabled={!hydrated}
                className="w-full rounded-full border-2 border-charcoal-deep bg-warm-cream px-6 py-3.5 text-[15px] font-extrabold text-charcoal-text shadow-[0_5px_0_#111112] transition hover:bg-pure-white active:translate-y-0.5 active:shadow-[0_2px_0_#111112] disabled:opacity-60 cursor-pointer"
              >
                {isEn ? "Ranked 1v1" : "Cari Lawan (Ranked)"}
              </button>

              {/* Secondary: Party / Mabar */}
              <button
                type="button"
                onClick={() => openSheet("mabar", false)}
                disabled={!hydrated}
                className="w-full rounded-full border-2 border-charcoal-deep bg-warm-cream px-6 py-3.5 text-[15px] font-extrabold text-charcoal-text shadow-[0_5px_0_#111112] transition hover:bg-pure-white active:translate-y-0.5 active:shadow-[0_2px_0_#111112] disabled:opacity-60 cursor-pointer"
              >
                {isEn ? "Multiplayer Party" : "Mabar dengan Teman"}
              </button>

              {/* Secondary: Solo */}
              <button
                type="button"
                onClick={() => openSheet("solo")}
                disabled={!hydrated}
                className="w-full rounded-full border-2 border-charcoal-deep bg-warm-cream px-6 py-3.5 text-[15px] font-extrabold text-charcoal-text shadow-[0_5px_0_#111112] transition hover:bg-pure-white active:translate-y-0.5 active:shadow-[0_2px_0_#111112] disabled:opacity-60 cursor-pointer"
              >
                {isEn ? "Solo Practice" : "Latihan Solo"}
              </button>
            </div>

            {/* Subtle room-code & Wikipedia edition quick bar */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-warm-cream/75">
              <button
                type="button"
                onClick={() => openSheet("mabar", true)}
                className="underline decoration-warm-cream/40 underline-offset-4 transition hover:text-lime-accent hover:decoration-lime-accent cursor-pointer"
              >
                {isEn ? "Have a room code?" : "Punya kode room?"}
              </button>
              <span aria-hidden="true" className="text-warm-cream/30">
                •
              </span>
              <button
                type="button"
                onClick={() => handleLanguageChange(language === "id" ? "en" : "id")}
                className="transition hover:text-lime-accent cursor-pointer"
                title={isEn ? "Switch Wikipedia edition" : "Ganti edisi Wikipedia"}
              >
                Wikipedia:{" "}
                <span className="font-extrabold text-warm-cream">
                  {language === "id" ? "Bahasa Indonesia" : "English"}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* ===== Below the Fold (Single Centered Column on Warm Cream) ===== */}
      <div className="dot-bg w-full flex-1 px-4 sm:px-6">
        <BelowFoldSections
          uiLang={uiLang}
          wikiLang={language}
          isLoggedIn={!!user}
          leaderboard={leaderboard}
          leaderboardLoading={leaderboardLoading}
          dailyLeaderboard={dailyLeaderboard}
          dailyLeaderboardLoading={dailyLeaderboardLoading}
          dailyTotalPlayers={dailyTotalPlayers}
          topDonators={topDonators}
          onOpenRegister={() => openAuth("register")}
        />
      </div>

      {/* ===== Mode Setup Sheet ===== */}
      {sheetMode !== null && (
        <ModeSheet
          sheetMode={sheetMode}
          uiLang={uiLang}
          username={username}
          maxUsernameLength={MAX_USERNAME_LENGTH}
          roomCode={roomCode}
          invitedTo={invitedTo}
          language={language}
          loggedInUsername={user?.username ?? null}
          busy={busy}
          actionMode={actionMode}
          error={error}
          focusRoomCode={focusRoomCode}
          onUsernameChange={setUsername}
          onRoomCodeChange={setRoomCode}
          onLanguageChange={handleLanguageChange}
          onMatchmaking={handleMatchmaking}
          onCreate={handleCreate}
          onJoin={handleJoin}
          onSolo={handleSolo}
          onOpenAuth={() => {
            setSheetMode(null);
            openAuth("login");
          }}
          onClose={closeSheet}
        />
      )}

      {/* ===== Auth Modal ===== */}
      {showAuthModal && (
        <AuthModal
          open={showAuthModal}
          uiLang={uiLang}
          authType={authType}
          authUsername={authUsername}
          authPassword={authPassword}
          authError={authError}
          authLoading={authLoading}
          onUsernameChange={setAuthUsername}
          onPasswordChange={setAuthPassword}
          onSwitchType={(t) => openAuth(t)}
          onSubmit={handleAuthSubmit}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </main>
  );
}
