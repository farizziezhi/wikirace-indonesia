"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Crown,
  Fire,
  Lightning,
  LockSimple,
  Sword,
  Trophy,
} from "@phosphor-icons/react";
import { getSavedUiLanguage } from "@/lib/client-id";
import { getCosmeticById, getNameColorClass } from "@/lib/cosmetics";
import CosmeticsShop from "@/components/profile/CosmeticsShop";
import LanguageToggle from "@/components/LanguageToggle";
import PlayerAvatar from "@/components/PlayerAvatar";

interface PlayerStats {
  username: string;
  elo: number;
  games_played: number;
  wins: number;
  losses: number;
  equipped_title?: string;
  daily_streak?: number;
  last_daily_challenge_completed_at?: string;
  points?: number;
  unlocked_cosmetics?: string[];
  equipped_avatar?: string;
  equipped_frame?: string;
  equipped_name_color?: string;
  equipped_confetti?: string;
  equipped_badge?: string;
  avg_clicks?: number;
  best_duration?: number | null;
  daily_completed_count?: number;
}

interface PlayerMatch {
  id: number;
  elo_change: number;
  start_article: string;
  end_article: string;
  clicks: number;
  duration: number;
  won: number;
  played_at: number;
}

interface TitleItem {
  id: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  isEligible: (stats: PlayerStats | null) => boolean;
}

const TITLES: TitleItem[] = [
  {
    id: "novice",
    nameId: "Pemula Wikipedia",
    nameEn: "Wikipedia Rookie",
    descId: "Gelar bawaan untuk semua pemain.",
    descEn: "Default title for all players.",
    isEligible: () => true,
  },
  {
    id: "explorer",
    nameId: "Penjelajah Link",
    nameEn: "Link Explorer",
    descId: "Capai rating ELO minimal 1100.",
    descEn: "Reach ELO rating of 1100 or above.",
    isEligible: (stats) => (stats?.elo ?? 1200) >= 1100,
  },
  {
    id: "racer",
    nameId: "Pembalap Kata",
    nameEn: "Word Racer",
    descId: "Capai rating ELO minimal 1300.",
    descEn: "Reach ELO rating of 1300 or above.",
    isEligible: (stats) => (stats?.elo ?? 1200) >= 1300,
  },
  {
    id: "knight",
    nameId: "Ksatria Artikel",
    nameEn: "Article Knight",
    descId: "Capai rating ELO minimal 1500.",
    descEn: "Reach ELO rating of 1500 or above.",
    isEligible: (stats) => (stats?.elo ?? 1200) >= 1500,
  },
  {
    id: "legend",
    nameId: "Legenda WikiRace",
    nameEn: "WikiRace Legend",
    descId: "Capai rating ELO minimal 1700.",
    descEn: "Reach ELO rating of 1700 or above.",
    isEligible: (stats) => (stats?.elo ?? 1200) >= 1700,
  },
  {
    id: "champion",
    nameId: "Juara Bertahan",
    nameEn: "Reigning Champion",
    descId: "Menangkan minimal 50 kali pertandingan.",
    descEn: "Win at least 50 games.",
    isEligible: (stats) => (stats?.wins ?? 0) >= 50,
  },
  {
    id: "veteran",
    nameId: "Veteran Penjelajah",
    nameEn: "Veteran Explorer",
    descId: "Mainkan minimal 100 kali pertandingan.",
    descEn: "Play at least 100 games.",
    isEligible: (stats) => (stats?.games_played ?? 0) >= 100,
  },
  {
    id: "doctor",
    nameId: "Doktor Wiki",
    nameEn: "Wiki Doctor",
    descId: "Menangkan minimal 10 pertandingan dengan win rate >= 70%.",
    descEn: "Win at least 10 games with win rate >= 70%.",
    isEligible: (stats) => {
      const wins = stats?.wins ?? 0;
      const games = stats?.games_played ?? 0;
      const winRate = games > 0 ? wins / games : 0;
      return wins >= 10 && winRate >= 0.7;
    },
  },
];

interface AchievementItem {
  id: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  Icon: typeof Trophy;
  isUnlocked: (stats: PlayerStats | null) => boolean;
}

const ACHIEVEMENTS: AchievementItem[] = [
  {
    id: "first_win",
    nameId: "Kemenangan Pertama",
    nameEn: "First Victory",
    descId: "Menangkan 1 pertandingan ranked.",
    descEn: "Win 1 ranked match.",
    Icon: Trophy,
    isUnlocked: (stats) => (stats?.wins ?? 0) >= 1,
  },
  {
    id: "dedicated",
    nameId: "Pemain Setia",
    nameEn: "Dedicated Player",
    descId: "Mainkan 25 pertandingan ranked.",
    descEn: "Play 25 ranked matches.",
    Icon: Lightning,
    isUnlocked: (stats) => (stats?.games_played ?? 0) >= 25,
  },
  {
    id: "elite",
    nameId: "Pemain Elit",
    nameEn: "Elite Player",
    descId: "Capai rating ELO minimal 1400.",
    descEn: "Reach ELO rating of 1400+.",
    Icon: Crown,
    isUnlocked: (stats) => (stats?.elo ?? 1200) >= 1400,
  },
  {
    id: "conqueror",
    nameId: "Sang Penakluk",
    nameEn: "The Conqueror",
    descId: "Menangkan 100 pertandingan ranked.",
    descEn: "Win 100 ranked matches.",
    Icon: Sword,
    isUnlocked: (stats) => (stats?.wins ?? 0) >= 100,
  },
];

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);

  const [uiLanguage, setUiLanguage] = useState<"id" | "en">("id");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [matches, setMatches] = useState<PlayerMatch[]>([]);

  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [titleLoading, setTitleLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setUiLanguage(getSavedUiLanguage());

    async function load() {
      setProfileLoading(true);
      setProfileError(null);
      try {
        const res = await fetch(`/api/profile/${encodeURIComponent(username)}`);
        const data = await res.json();
        if (!res.ok || data.error) {
          setProfileError(data.error ?? "Gagal memuat profil.");
        } else {
          setStats(data.stats);
          setMatches(data.matches || []);
        }
      } catch {
        setProfileError("Koneksi gagal ke server.");
      } finally {
        setProfileLoading(false);
      }
    }

    async function checkSession() {
      try {
        const res = await fetch("/api/auth");
        const data = await res.json();
        if (data.loggedIn) setCurrentUser(data.username);
      } catch {
        // ignore
      }
    }

    void load();
    void checkSession();
  }, [username]);

  useEffect(() => {
    if (!toast) return;
    const tId = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(tId);
  }, [toast]);

  async function handleEquipTitle(titleName: string) {
    setTitleLoading(titleName);
    try {
      const res = await fetch("/api/profile/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: titleName }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setToast(data.error ?? "Gagal memperbarui gelar.");
      } else {
        setToast(uiLanguage === "en" ? "Title equipped!" : "Gelar berhasil dipasang!");
        if (stats) setStats({ ...stats, equipped_title: titleName });
      }
    } catch {
      setToast("Gagal terhubung ke server.");
    } finally {
      setTitleLoading(null);
    }
  }

  const isEn = uiLanguage === "en";
  const isOwner = !!currentUser && currentUser.toLowerCase() === username.toLowerCase();
  const winRate =
    stats && stats.games_played > 0
      ? Math.round((stats.wins / stats.games_played) * 100)
      : 0;

  const eloVal = stats?.elo ?? 1200;
  const tierName =
    eloVal < 1100
      ? isEn
        ? "Novice"
        : "Pemula"
      : eloVal < 1300
        ? isEn
          ? "Explorer"
          : "Penjelajah"
        : isEn
          ? "Speedrunner"
          : "Legenda";

  // Build ELO chart points from last 10 matches
  const recentMatchesForChart = matches.slice(0, 10);
  const eloHistoryPoints: number[] = [];
  let trackingElo = eloVal;
  eloHistoryPoints.push(trackingElo);
  for (const m of recentMatchesForChart) {
    trackingElo -= m.elo_change;
    eloHistoryPoints.push(trackingElo);
  }
  eloHistoryPoints.reverse();

  const minElo = eloHistoryPoints.length > 0 ? Math.min(...eloHistoryPoints) : 1200;
  const maxElo = eloHistoryPoints.length > 0 ? Math.max(...eloHistoryPoints) : 1200;
  const eloRange = maxElo - minElo;
  const minVal = eloRange === 0 ? minElo - 50 : minElo - Math.max(10, eloRange * 0.15);
  const maxVal = eloRange === 0 ? maxElo + 50 : maxElo + Math.max(10, eloRange * 0.15);
  const valueDelta = maxVal - minVal;
  const chartWidth = 500;
  const chartHeight = 90;

  const chartPoints = eloHistoryPoints.map((elo, idx) => ({
    x: eloHistoryPoints.length > 1 ? (idx / (eloHistoryPoints.length - 1)) * chartWidth : chartWidth / 2,
    y: chartHeight - ((elo - minVal) / valueDelta) * chartHeight,
    elo,
  }));

  let linePathD = "";
  let areaPathD = "";
  if (chartPoints.length > 1) {
    linePathD = chartPoints
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
      .join(" ");
    areaPathD = `${linePathD} L ${chartPoints[chartPoints.length - 1].x} ${chartHeight} L ${chartPoints[0].x} ${chartHeight} Z`;
  }

  return (
    <main className="dot-bg flex min-h-screen w-full flex-col bg-warm-cream px-4 pb-20 sm:px-6">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[780px] items-center justify-between gap-3 py-4 sm:py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>{isEn ? "Home" : "Beranda"}</span>
        </Link>

        <LanguageToggle onChange={setUiLanguage} />
      </header>

      <div className="mx-auto flex w-full max-w-[780px] flex-col gap-6 pt-2">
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

        {profileLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-14 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-charcoal-text border-t-transparent" />
            <span className="text-sm font-bold text-medium-gray">
              {isEn ? "Loading profile..." : "Memuat data profil..."}
            </span>
          </div>
        ) : profileError ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-12 text-center">
            <p className="text-base font-black text-burnt-orange">{profileError}</p>
            <Link
              href="/"
              className="rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-6 py-2.5 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep"
            >
              {isEn ? "Back to Home" : "Kembali ke Beranda"}
            </Link>
          </div>
        ) : (
          <>
            {/* ===== 1. Profile Hero Card ===== */}
            <section className="flex flex-col items-center gap-5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 sm:flex-row sm:items-center">
              <PlayerAvatar
                username={username}
                avatarId={stats?.equipped_avatar}
                frameId={stats?.equipped_frame}
                size="lg"
              />

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                  <h1
                    className={`truncate text-2xl font-black tracking-tight sm:text-3xl ${
                      getNameColorClass(stats?.equipped_name_color) || "text-charcoal-text"
                    }`}
                  >
                    {username}
                  </h1>
                  <span className="rounded-full border border-charcoal-text bg-lime-accent px-3 py-0.5 text-xs font-extrabold text-charcoal-text">
                    {tierName}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  {stats?.equipped_badge && (() => {
                    const b = getCosmeticById(stats.equipped_badge);
                    if (!b) return null;
                    return (
                      <span className={`rounded-full border border-charcoal-text px-3 py-1 text-xs font-black ${b.previewClass}`}>
                        {isEn ? b.nameEn : b.nameId}
                      </span>
                    );
                  })()}
                  {stats?.equipped_title && (
                    <span className="rounded-full bg-charcoal-text px-3 py-1 text-xs font-bold text-lime-accent">
                      {stats.equipped_title}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-light-beige px-3 py-1 text-xs font-bold text-charcoal-text">
                    <Fire size={13} weight="fill" className="text-burnt-orange" />
                    <span>
                      {stats?.daily_streak ?? 0} {isEn ? "day streak" : "hari streak"}
                    </span>
                  </span>
                  <span className="rounded-full bg-light-beige px-3 py-1 font-mono text-xs font-bold tabular-nums text-charcoal-text">
                    {(stats?.points ?? 0).toLocaleString()} WikiPoints
                  </span>
                </div>
              </div>
            </section>

            {/* ===== 2. Stats Grid ===== */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">ELO Rating</span>
                <p className="mt-1 font-mono text-2xl font-black tabular-nums text-charcoal-text">
                  {eloVal}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">Win Rate</span>
                <p className="mt-1 font-mono text-2xl font-black tabular-nums text-charcoal-text">
                  {winRate}%
                </p>
              </div>
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Matches" : "Total Main"}
                </span>
                <p className="mt-1 font-mono text-2xl font-black tabular-nums text-charcoal-text">
                  {stats?.games_played ?? 0}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">W / L</span>
                <p className="mt-1 font-mono text-2xl font-black tabular-nums text-charcoal-text">
                  {stats?.wins ?? 0}
                  <span className="mx-1 text-base text-medium-gray">/</span>
                  {stats?.losses ?? 0}
                </p>
              </div>
            </section>

            {/* ===== 2b. Personal Best Stats ===== */}
            <section className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Avg Clicks" : "Rata-rata Klik"}
                </span>
                <p className="mt-1 font-mono text-xl font-black tabular-nums text-charcoal-text sm:text-2xl">
                  {stats?.avg_clicks ? stats.avg_clicks : "—"}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Fastest Win" : "Waktu Tercepat"}
                </span>
                <p className="mt-1 font-mono text-xl font-black tabular-nums text-charcoal-text sm:text-2xl">
                  {stats?.best_duration !== null && stats?.best_duration !== undefined
                    ? `${Math.floor(stats.best_duration / 60)}:${String(stats.best_duration % 60).padStart(2, "0")}`
                    : "—"}
                </p>
              </div>
              <div className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Dailies Done" : "Total Daily"}
                </span>
                <p className="mt-1 font-mono text-xl font-black tabular-nums text-charcoal-text sm:text-2xl">
                  {stats?.daily_completed_count ?? 0}
                </p>
              </div>
            </section>

            {/* ===== 3. ELO History Chart ===== */}
            <section className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black text-charcoal-text">
                  {isEn ? "ELO History" : "Riwayat ELO"}
                </h2>
                {matches.length > 0 && (
                  <span className="font-mono text-xs font-bold text-medium-gray tabular-nums">
                    Min {minElo} • Max {maxElo}
                  </span>
                )}
              </div>

              <div className="flex h-[120px] w-full items-center justify-center overflow-hidden rounded-xl border border-warm-gray bg-warm-cream/60 p-3">
                {eloHistoryPoints.length <= 1 ? (
                  <span className="text-xs font-semibold text-medium-gray">
                    {isEn
                      ? "Play at least 2 ranked matches to see your ELO trend."
                      : "Mainkan minimal 2 pertandingan ranked untuk melihat grafik ELO."}
                  </span>
                ) : (
                  <svg
                    width="100%"
                    height="100%"
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    preserveAspectRatio="none"
                    className="h-full w-full overflow-visible"
                  >
                    <defs>
                      <linearGradient id="eloTrendLight" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#D2FF00" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#D2FF00" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={areaPathD} fill="url(#eloTrendLight)" />
                    <path
                      d={linePathD}
                      fill="none"
                      stroke="#282C20"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {chartPoints.map((pt, idx) => (
                      <g key={idx}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill="#D2FF00"
                          stroke="#282C20"
                          strokeWidth="2"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 8}
                          textAnchor="middle"
                          fill="#282C20"
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          {pt.elo}
                        </text>
                      </g>
                    ))}
                  </svg>
                )}
              </div>
            </section>

            {/* ===== 4. Cosmetics Shop ===== */}
            {stats && (
              <CosmeticsShop
                uiLanguage={uiLanguage}
                username={username}
                stats={stats}
                isOwner={isOwner}
                onStatsUpdated={(next) =>
                  setStats((prev) => (prev ? { ...prev, ...next } : prev))
                }
                onToast={(msg) => setToast(msg)}
              />
            )}

            {/* ===== 5. Achievements & Titles ===== */}
            <section className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5">
              <div className="mb-4 flex items-center justify-between border-b border-warm-gray pb-3">
                <h2 className="text-base font-black text-charcoal-text">
                  {isEn ? "Achievements & Titles" : "Pencapaian & Gelar"}
                </h2>
                <span className="rounded-full bg-light-beige px-2.5 py-0.5 text-xs font-extrabold text-charcoal-text">
                  {ACHIEVEMENTS.filter((a) => a.isUnlocked(stats)).length}/{ACHIEVEMENTS.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {ACHIEVEMENTS.map(({ id, nameEn, nameId, descEn, descId, Icon, isUnlocked }) => {
                  const unlocked = isUnlocked(stats);
                  return (
                    <div
                      key={id}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-center ${
                        unlocked
                          ? "border-charcoal-text bg-lime-accent/20 text-charcoal-text"
                          : "border-warm-gray bg-warm-cream/40 text-medium-gray opacity-60"
                      }`}
                    >
                      <Icon size={24} weight={unlocked ? "fill" : "regular"} />
                      <span className="text-xs font-extrabold">{isEn ? nameEn : nameId}</span>
                      <span className="text-[11px] leading-snug text-medium-gray">
                        {isEn ? descEn : descId}
                      </span>
                    </div>
                  );
                })}
              </div>

              <h3 className="mt-6 mb-3 text-xs font-black uppercase tracking-wider text-medium-gray">
                {isEn ? "Player Titles" : "Gelar Pemain"}
              </h3>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {TITLES.map((title) => {
                  const eligible = title.isEligible(stats);
                  const displayTitle = isEn ? title.nameEn : title.nameId;
                  const isEquipped =
                    stats?.equipped_title === title.nameEn ||
                    stats?.equipped_title === title.nameId;

                  return (
                    <div
                      key={title.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3.5 ${
                        isEquipped
                          ? "border-charcoal-text bg-lime-accent/20"
                          : eligible
                            ? "border-warm-gray bg-pure-white"
                            : "border-warm-gray/60 bg-warm-cream/40 opacity-60"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-charcoal-text">
                          {displayTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-medium-gray">
                          {isEn ? title.descEn : title.descId}
                        </p>
                      </div>

                      {isOwner ? (
                        isEquipped ? (
                          <span className="shrink-0 rounded-full bg-charcoal-text px-3 py-1 text-xs font-bold text-lime-accent">
                            {isEn ? "Active" : "Aktif"}
                          </span>
                        ) : eligible ? (
                          <button
                            type="button"
                            onClick={() => handleEquipTitle(displayTitle)}
                            disabled={titleLoading !== null}
                            className="shrink-0 rounded-full border-2 border-charcoal-text bg-lime-accent px-3.5 py-1 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep cursor-pointer"
                          >
                            {titleLoading === displayTitle ? "..." : isEn ? "Equip" : "Pasang"}
                          </button>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-light-beige px-2.5 py-1 text-xs font-bold text-medium-gray">
                            <LockSimple size={12} weight="bold" />
                            {isEn ? "Locked" : "Kunci"}
                          </span>
                        )
                      ) : (
                        isEquipped && (
                          <span className="shrink-0 rounded-full bg-charcoal-text px-3 py-1 text-xs font-bold text-lime-accent">
                            {isEn ? "Active" : "Aktif"}
                          </span>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ===== 6. Match History ===== */}
            <section className="overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white">
              <div className="flex items-center justify-between border-b border-warm-gray px-5 py-4">
                <h2 className="text-base font-black text-charcoal-text">
                  {isEn ? "Match History" : "Riwayat Pertandingan"}
                </h2>
                <span className="rounded-full bg-light-beige px-2.5 py-0.5 text-xs font-extrabold text-charcoal-text">
                  {matches.length}
                </span>
              </div>

              {matches.length === 0 ? (
                <div className="p-10 text-center text-xs font-semibold text-medium-gray">
                  {isEn ? "No recorded ranked matches yet." : "Belum ada riwayat pertandingan ranked."}
                </div>
              ) : (
                <ul className="divide-y divide-warm-gray/70 px-5">
                  {matches.map((match) => {
                    const isWin = match.won === 1;
                    const dateStr = new Date(match.played_at).toLocaleDateString(
                      isEn ? "en-US" : "id-ID",
                      { day: "numeric", month: "short", year: "numeric" },
                    );
                    return (
                      <li
                        key={match.id}
                        className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                                isWin
                                  ? "bg-lime-accent text-charcoal-text"
                                  : "bg-burnt-orange/15 text-burnt-orange"
                              }`}
                            >
                              {isWin ? (isEn ? "Win" : "Menang") : isEn ? "Loss" : "Kalah"}
                            </span>
                            <span className="text-medium-gray">{dateStr}</span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm font-bold text-charcoal-text">
                            <span className="max-w-[160px] truncate">
                              {match.start_article.replace(/_/g, " ")}
                            </span>
                            <ArrowRight size={13} weight="bold" className="shrink-0 text-medium-gray" />
                            <span className="max-w-[160px] truncate underline decoration-lime-accent decoration-2 underline-offset-2">
                              {match.end_article.replace(/_/g, " ")}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                          <span className="text-medium-gray">
                            {match.clicks} {isEn ? "clks" : "klik"} • {match.duration}s
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 font-extrabold ${
                              match.elo_change >= 0
                                ? "bg-lime-accent/35 text-charcoal-text"
                                : "bg-burnt-orange/15 text-burnt-orange"
                            }`}
                          >
                            {match.elo_change >= 0 ? `+${match.elo_change}` : match.elo_change}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
