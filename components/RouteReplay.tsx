"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CaretDoubleLeft,
  CaretLeft,
  Play,
  Pause,
  CaretRight,
  CaretDoubleRight,
  Lightning,
  ArrowCounterClockwise,
  X,
  FlagCheckered,
  XCircle,
  ChartBar,
  Path,
} from "@phosphor-icons/react";
import { computeResultBadges, type AchievementBadge } from "@/lib/achievements";
import { avatarColor, initials } from "@/lib/avatar";
import type { RouteStep } from "@/lib/types";
import { translations } from "@/lib/translations";
import type { RankedPlayer } from "./Results";

interface RouteReplayProps {
  rows: RankedPlayer[];
  winnerId: string | null;
  onClose: () => void;
  language: "id" | "en";
}

type Speed = 1 | 2 | 4;

export interface CategoryCount {
  name: string;
  count: number;
}

export function categorizeRoute(route: RouteStep[], language: "id" | "en"): CategoryCount[] {
  if (route.length === 0) return [];

  const idCategories = [
    {
      name: "Sejarah & Politik",
      keywords: [
        "sejarah", "politik", "perang", "presiden", "kerajaan", "dinasti",
        "kemerdekaan", "dunia", "pahlawan", "sultan", "bupati", "menteri",
        "pemerintah", "kabinet", "undang", "hukum", "sejarawan", "pasukan",
        "monarki", "republik",
      ],
    },
    {
      name: "Sains & Teknologi",
      keywords: [
        "sains", "teknologi", "komputer", "fisika", "kimia", "biologi",
        "matematika", "angkasa", "planet", "penemu", "internet", "program",
        "elektronik", "mesin", "pesawat", "telepon", "software", "hardware",
        "astronomi", "medis", "kedokteran",
      ],
    },
    {
      name: "Geografi & Tempat",
      keywords: [
        "negara", "kota", "gunung", "sungai", "pulau", "provinsi", "daerah",
        "benua", "laut", "wilayah", "danau", "kecamatan", "kabupaten", "desa",
        "samudra", "selat", "pantai", "lembah", "peta", "lokasi", "asia",
        "eropa", "amerika", "afrika",
      ],
    },
    {
      name: "Seni, Budaya & Olahraga",
      keywords: [
        "musik", "film", "seni", "budaya", "sepak", "bola", "atlet", "lagu",
        "tari", "tradisional", "bahasa", "sastra", "game", "olahraga",
        "lukisan", "drama", "teater", "musisi", "aktor", "sutradara", "komik",
        "novel", "puisi", "stadion", "juara",
      ],
    },
  ];

  const enCategories = [
    {
      name: "History & Politics",
      keywords: [
        "history", "war", "president", "kingdom", "dynasty", "politics",
        "empire", "treaty", "independence", "minister", "government",
        "parliament", "law", "governor",
      ],
    },
    {
      name: "Science & Tech",
      keywords: [
        "science", "tech", "computer", "physics", "chemistry", "biology",
        "math", "space", "planet", "internet", "software", "machine",
        "aircraft", "phone", "engineer",
      ],
    },
    {
      name: "Geography & Places",
      keywords: [
        "country", "city", "river", "mountain", "island", "province",
        "capital", "continent", "sea", "lake", "ocean", "valley", "desert",
        "gulf", "strait",
      ],
    },
    {
      name: "Arts, Culture & Sports",
      keywords: [
        "music", "movie", "art", "culture", "football", "soccer", "sport",
        "song", "dance", "traditional", "literature", "game", "painting",
        "actor", "director", "musician", "athlete", "championship",
      ],
    },
  ];

  const categories = language === "en" ? enCategories : idCategories;
  const counts: Record<string, number> = {};
  categories.forEach((c) => {
    counts[c.name] = 0;
  });

  route.forEach((step) => {
    const title = step.article.toLowerCase().replace(/_/g, " ");
    for (const cat of categories) {
      if (cat.keywords.some((kw) => title.includes(kw))) {
        counts[cat.name]++;
        break;
      }
    }
  });

  const sorted = Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  if (sorted.length === 0) {
    return [
      {
        name: language === "en" ? "General Knowledge" : "Pengetahuan Umum",
        count: route.length,
      },
    ];
  }

  return sorted;
}

export function getDrivingStyle(
  route: RouteStep[],
  playerStatus: string,
  language: "id" | "en",
) {
  const steps = route.length;
  const t = translations[language];

  let avgReactionTime = 0;
  if (steps > 1) {
    const totalTime = route[steps - 1].timestamp - route[0].timestamp;
    avgReactionTime = totalTime / (steps - 1);
  }

  const uniqueArticles = new Set(route.map((s) => s.article)).size;
  const backtracks = steps - uniqueArticles;
  const efficiency = steps > 0 ? Math.round((uniqueArticles / steps) * 100) : 0;

  let style = t.styleSafe;
  let desc =
    language === "en"
      ? "Clean and steady navigation progress."
      : "Navigasi bersih dan stabil sepanjang balapan.";

  if (playerStatus === "finished") {
    if (avgReactionTime > 0 && avgReactionTime < 3.5) {
      style = t.styleSpeedster;
      desc =
        language === "en"
          ? "Fast link navigation with low decision latency."
          : "Navigasi tautan cepat dengan waktu pikir singkat.";
    } else if (avgReactionTime >= 8.0) {
      style = t.styleThinker;
      desc =
        language === "en"
          ? "Carefully analyzes each link for the optimal target path."
          : "Menganalisis setiap tautan secara matang demi jalur optimal.";
    } else if (backtracks === 0 && steps > 3) {
      style = t.styleNavigator;
      desc =
        language === "en"
          ? "Straight run to the destination with zero backtracks."
          : "Jalur mulus tanpa pernah memutar balik.";
    } else if (steps > 15) {
      style = t.styleDrifter;
      desc =
        language === "en"
          ? "Navigated through many detours before reaching the goal."
          : "Melintasi banyak rute memutar sebelum mencapai tujuan.";
    }
  } else {
    desc =
      language === "en"
        ? "Did not reach the destination."
        : "Tidak berhasil mencapai tujuan.";
  }

  return {
    style,
    desc,
    avgReactionTime,
    efficiency,
  };
}

export default function RouteReplay({
  rows,
  winnerId,
  onClose,
  language,
}: RouteReplayProps) {
  const playableRows = useMemo(
    () => rows.filter((row) => row.route.length > 0),
    [rows],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    playableRows.map((row) => row.player.clientId),
  );
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [playerTabs, setPlayerTabs] = useState<Record<string, "route" | "analytics">>({});

  const selectedRows = useMemo(
    () => playableRows.filter((row) => selectedIds.includes(row.player.clientId)),
    [playableRows, selectedIds],
  );

  const maxSteps = useMemo(() => {
    if (selectedRows.length === 0) return 0;
    return Math.max(...selectedRows.map((r) => r.route.length - 1), 0);
  }, [selectedRows]);

  useEffect(() => {
    if (!playing) return;
    const intervalTime = 1200 / speed;
    const timer = window.setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= maxSteps) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalTime);
    return () => window.clearInterval(timer);
  }, [playing, maxSteps, speed]);

  const resetReplay = useCallback(() => {
    setPlaying(false);
    setCurrentStepIndex(0);
  }, []);

  function togglePlayer(clientId: string) {
    setSelectedIds((prev) => {
      const next = prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId];
      setCurrentStepIndex(0);
      setPlaying(false);
      return next;
    });
  }

  function cycleSpeed() {
    setSpeed((current) => (current === 1 ? 2 : current === 2 ? 4 : 1));
  }

  const togglePlayerTab = (clientId: string, tab: "route" | "analytics") => {
    setPlayerTabs((prev) => ({ ...prev, [clientId]: tab }));
  };

  const t = translations[language];

  return (
    <div
      className="fixed inset-0 z-50 flex bg-charcoal-deep/75 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.compareDesc}
    >
      <div className="dot-bg mx-auto flex w-full max-w-[1200px] flex-col gap-4 overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-warm-cream p-4 text-charcoal-text sm:p-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-gray pb-3">
          <div>
            <h2 className="text-xl font-black tracking-tight text-charcoal-text sm:text-2xl">
              {t.compareTitle}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-medium-gray">
              {language === "en"
                ? "Step-by-step route comparison and navigation stats"
                : "Perbandingan langkah rute dan statistik navigasi"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige cursor-pointer"
          >
            <X size={15} weight="bold" />
            <span>{t.close}</span>
          </button>
        </header>

        {/* Player Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-warm-gray bg-pure-white p-2.5">
          <span className="mr-1 text-xs font-bold text-medium-gray">
            {language === "en" ? "Players:" : "Pemain:"}
          </span>
          {playableRows.map((row) => {
            const checked = selectedIds.includes(row.player.clientId);
            return (
              <button
                key={row.player.clientId}
                type="button"
                onClick={() => togglePlayer(row.player.clientId)}
                className={`rounded-full border px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                  checked
                    ? "border-charcoal-text bg-lime-accent text-charcoal-text"
                    : "border-warm-gray bg-light-beige/60 text-medium-gray hover:text-charcoal-text"
                }`}
              >
                {row.player.username}
              </button>
            );
          })}
        </div>

        {/* Player Columns */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto md:grid-cols-2 lg:grid-cols-3">
          {selectedRows.map((row) => (
            <ReplayColumn
              key={row.player.clientId}
              row={row}
              winnerId={winnerId}
              currentStepIndex={currentStepIndex}
              activeTab={playerTabs[row.player.clientId] ?? "route"}
              onTabChange={(tab) => togglePlayerTab(row.player.clientId, tab)}
              language={language}
            />
          ))}
        </div>

        {/* Scrubber & Controls */}
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4">
          <div className="flex w-full items-center gap-3">
            <span className="shrink-0 font-mono text-xs font-extrabold text-medium-gray">
              START
            </span>
            <input
              type="range"
              min="0"
              max={maxSteps}
              value={currentStepIndex}
              onChange={(e) => {
                setPlaying(false);
                setCurrentStepIndex(Number(e.target.value));
              }}
              className="h-2.5 flex-1 cursor-pointer appearance-none rounded-lg bg-light-beige accent-charcoal-text focus:outline-none"
            />
            <span className="shrink-0 font-mono text-xs font-extrabold text-charcoal-text">
              GOAL
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-medium-gray">
              <span>{t.stepLabel}:</span>
              <span className="rounded-full bg-light-beige px-2.5 py-0.5 font-extrabold text-charcoal-text tabular-nums">
                {currentStepIndex} / {maxSteps}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setCurrentStepIndex(0);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-warm-gray bg-pure-white text-charcoal-text hover:bg-light-beige cursor-pointer"
                title="First Step"
              >
                <CaretDoubleLeft size={14} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setCurrentStepIndex((prev) => Math.max(0, prev - 1));
                }}
                className="inline-flex h-10 items-center gap-1 rounded-full border border-warm-gray bg-pure-white px-3.5 text-xs font-extrabold text-charcoal-text hover:bg-light-beige cursor-pointer"
              >
                <CaretLeft size={13} weight="bold" />
                <span>{t.prevStepBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-charcoal-text border-b-3 bg-lime-accent px-5 text-xs font-black text-charcoal-text transition hover:bg-lime-deep cursor-pointer"
              >
                {playing ? (
                  <>
                    <Pause size={14} weight="bold" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play size={14} weight="fill" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setCurrentStepIndex((prev) => Math.min(maxSteps, prev + 1));
                }}
                className="inline-flex h-10 items-center gap-1 rounded-full border border-warm-gray bg-pure-white px-3.5 text-xs font-extrabold text-charcoal-text hover:bg-light-beige cursor-pointer"
              >
                <span>{t.nextStepBtn}</span>
                <CaretRight size={13} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setCurrentStepIndex(maxSteps);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-warm-gray bg-pure-white text-charcoal-text hover:bg-light-beige cursor-pointer"
                title="Last Step"
              >
                <CaretDoubleRight size={14} weight="bold" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleSpeed}
                className="inline-flex h-10 items-center gap-1 rounded-full border border-warm-gray bg-pure-white px-3.5 font-mono text-xs font-extrabold text-charcoal-text hover:bg-light-beige cursor-pointer"
              >
                <Lightning size={13} weight="fill" />
                <span>{speed}x</span>
              </button>
              <button
                type="button"
                onClick={resetReplay}
                className="inline-flex h-10 items-center gap-1 rounded-full border border-warm-gray bg-pure-white px-3.5 text-xs font-extrabold text-charcoal-text hover:bg-light-beige cursor-pointer"
              >
                <ArrowCounterClockwise size={13} weight="bold" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ReplayColumnProps {
  row: RankedPlayer;
  winnerId: string | null;
  currentStepIndex: number;
  activeTab: "route" | "analytics";
  onTabChange: (tab: "route" | "analytics") => void;
  language: "id" | "en";
}

function ReplayColumn({
  row,
  winnerId,
  currentStepIndex,
  activeTab,
  onTabChange,
  language,
}: ReplayColumnProps) {
  const { player, route } = row;
  const color = avatarColor(player.username);
  const visibleIndex = Math.min(currentStepIndex, route.length - 1);
  const stepCount = Math.max(0, route.length - 1);

  const analytics = useMemo(
    () => getDrivingStyle(route, player.status, language),
    [route, player.status, language],
  );
  const categories = useMemo(
    () => categorizeRoute(route, language),
    [route, language],
  );
  const badges = computeResultBadges({ player, route, winnerId });
  const t = translations[language];

  return (
    <section className="flex min-h-[340px] flex-col overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white text-charcoal-text">
      {/* Column Header */}
      <div className="border-b border-warm-gray bg-warm-cream/50 p-3.5">
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-charcoal-text text-xs font-extrabold uppercase text-pure-white"
            style={{ background: color }}
            aria-hidden="true"
          >
            {initials(player.username)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate text-sm font-black">
              <span>{player.username}</span>
              {winnerId === player.clientId && (
                <span className="rounded-full bg-lime-accent px-2 py-0.5 text-[11px] font-black text-charcoal-text">
                  {language === "en" ? "Winner" : "Juara"}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
              {player.status === "finished" ? (
                <span className="inline-flex items-center gap-1 font-bold text-charcoal-text">
                  <FlagCheckered size={12} weight="bold" />
                  <span>Finish</span>
                </span>
              ) : player.status === "surrendered" ? (
                <span className="inline-flex items-center gap-1 font-bold text-burnt-orange">
                  <XCircle size={12} weight="bold" />
                  <span>{language === "en" ? "Surrendered" : "Menyerah"}</span>
                </span>
              ) : (
                <span className="font-bold text-medium-gray">Playing</span>
              )}
              {player.elo !== undefined && (
                <span className="font-mono text-xs font-bold text-medium-gray">
                  • {player.elo} ELO
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-2.5 rounded-xl border border-warm-gray bg-pure-white px-3 py-1.5 text-xs">
          <span className="font-semibold text-medium-gray">{t.drivingStyle}: </span>
          <span className="font-extrabold text-charcoal-text">{analytics.style}</span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-xl bg-light-beige p-1">
          <button
            type="button"
            onClick={() => onTabChange("route")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "route"
                ? "border border-charcoal-text bg-pure-white text-charcoal-text shadow-xs"
                : "text-medium-gray hover:text-charcoal-text"
            }`}
          >
            <Path size={13} weight="bold" />
            <span>{t.routeTab}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange("analytics")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "analytics"
                ? "border border-charcoal-text bg-pure-white text-charcoal-text shadow-xs"
                : "text-medium-gray hover:text-charcoal-text"
            }`}
          >
            <ChartBar size={13} weight="bold" />
            <span>{t.analyticsTab}</span>
          </button>
        </div>
      </div>

      {/* Column Body */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {activeTab === "route" ? (
          <ol className="flex flex-col gap-2">
            {route.map((step, index) => {
              const visible = index <= visibleIndex;
              const active = index === visibleIndex;
              if (!visible) return null;

              const isLastStep = index === route.length - 1;
              const isFinishStep = player.status === "finished" && isLastStep;

              return (
                <li key={`${step.article}-${index}`}>
                  <div
                    className={`flex items-baseline justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      isFinishStep
                        ? "border-charcoal-text bg-lime-accent font-black text-charcoal-text"
                        : active
                          ? "border-charcoal-text bg-light-beige font-extrabold text-charcoal-text"
                          : "border-warm-gray bg-warm-cream/40 font-semibold text-charcoal-text"
                    }`}
                  >
                    <span className="truncate">
                      {index + 1}. {step.article.replace(/_/g, " ")}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-medium-gray tabular-nums">
                      {formatTime(step.timestamp)}
                    </span>
                  </div>
                </li>
              );
            })}

            {currentStepIndex >= stepCount && (
              <div className="mt-2 rounded-xl border border-dashed border-warm-gray bg-warm-cream/50 p-3 text-center text-xs">
                {player.status === "finished" ? (
                  <p className="font-bold text-charcoal-text">
                    {t.finishedIn
                      .replace("{time}", formatTime(route[route.length - 1]?.timestamp ?? 0))
                      .replace("{clicks}", String(stepCount))}
                  </p>
                ) : (
                  <p className="font-semibold text-medium-gray">
                    {language === "en" ? "Stopped after" : "Berhenti setelah"} {stepCount}{" "}
                    {language === "en" ? "moves." : "langkah."}
                  </p>
                )}
              </div>
            )}
          </ol>
        ) : (
          <div className="flex flex-col gap-3.5 text-xs">
            <p className="rounded-xl border border-warm-gray bg-warm-cream/60 p-3 font-medium leading-relaxed text-medium-gray">
              {analytics.desc}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-warm-gray bg-pure-white p-2.5">
                <span className="block text-xs font-semibold text-medium-gray">
                  {t.decisionIndex}
                </span>
                <span className="mt-0.5 block font-mono text-sm font-black text-charcoal-text">
                  {analytics.avgReactionTime > 0
                    ? t.secPerClick.replace("{sec}", analytics.avgReactionTime.toFixed(1))
                    : "—"}
                </span>
              </div>
              <div className="rounded-xl border border-warm-gray bg-pure-white p-2.5">
                <span className="block text-xs font-semibold text-medium-gray">
                  {t.navEfficiency}
                </span>
                <span className="mt-0.5 block font-mono text-sm font-black text-charcoal-text">
                  {analytics.efficiency}%
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between border-b border-warm-gray pb-1 font-bold text-charcoal-text">
                <span>{t.topCategories}</span>
                <span className="font-mono text-xs text-medium-gray">CLKS</span>
              </div>
              {categories.map((cat) => {
                const maxCount = Math.max(...categories.map((c) => c.count), 1);
                const percentage = Math.round((cat.count / maxCount) * 100);
                return (
                  <div key={cat.name} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between font-semibold text-charcoal-text">
                      <span>{cat.name}</span>
                      <span className="font-mono font-bold">{cat.count}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-light-beige">
                      <div
                        className="h-full rounded-full bg-lime-accent"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {badges.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-warm-gray pt-3">
                <span className="font-bold text-charcoal-text">
                  {language === "en" ? "Badges" : "Lencana"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {badges.map((badge) => (
                    <AchievementBadgePill key={badge.id} badge={badge} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function AchievementBadgePill({ badge }: { badge: AchievementBadge }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        badge.tone === "lime"
          ? "border-charcoal-text bg-lime-accent text-charcoal-text"
          : "border-warm-gray bg-warm-cream text-charcoal-text"
      }`}
    >
      {badge.label}
    </span>
  );
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
