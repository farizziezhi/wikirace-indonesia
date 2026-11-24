"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import WikiArticle from "@/components/WikiArticle";
import AudioToggleWidget from "@/components/AudioToggleWidget";
import type { WikiLanguage } from "@/lib/types";
import { playVictoryChime } from "@/lib/race-audio";
import { getConfettiColors, getWibDateString } from "@/lib/cosmetics";
import { useUiLang } from "@/lib/use-ui-lang";

type SoloMode = "time-attack" | "free-roam";

// Self-contained Canvas-based Confetti effect
function Confetti({ active, colors }: { active: boolean; colors: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Confetti particles definition
    const palette = colors.length > 0 ? colors : ["#D2FF00", "#FF6B00", "#B2C73A", "#282C20"];
    const particles = Array.from({ length: 90 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height - height,
      r: Math.random() * 5 + 4,
      d: Math.random() * height,
      color: palette[Math.floor(Math.random() * palette.length)],
      tilt: Math.random() * 10 - 5,
      tiltAngleIncremental: Math.random() * 0.08 + 0.02,
      tiltAngle: 0,
    }));

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p, idx) => {
        p.tiltAngle += p.tiltAngleIncremental;
        p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
        p.x += Math.sin(p.tiltAngle);
        p.tilt = Math.sin(p.tiltAngle - idx / 3) * 12;

        // Reset particle to top if it goes off screen
        if (p.y > height) {
          p.x = Math.random() * width;
          p.y = -20;
          p.tilt = Math.random() * 10 - 5;
        }

        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
        ctx.stroke();
      });
      animationId = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [active, colors]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ width: "100%", height: "100%" }}
    />
  );
}

function SoloPlayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const startArticle = searchParams.get("start") ?? "";
  const endArticle = searchParams.get("end") ?? "";
  const mode = (searchParams.get("mode") ?? "time-attack") as SoloMode;
  const language = (searchParams.get("lang") ?? "id") as WikiLanguage;
  const estimatedDepth = parseInt(searchParams.get("depth") ?? "-1", 10);

  const [currentArticle, setCurrentArticle] = useState(startArticle);
  const [clicks, setClicks] = useState(0);
  const uiLanguage = useUiLang();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const [route, setRoute] = useState<string[]>([startArticle]);
  const [startTime] = useState<number | null>(() => Date.now());
  const [copied, setCopied] = useState(false);

  // Daily Challenge States
  const [dailyStreak, setDailyStreak] = useState<number | null>(null);
  const [dailyMessage, setDailyMessage] = useState<string | null>(null);
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [dailyLoading, setDailyLoading] = useState(false);

  const isDaily = searchParams.get("daily") === "true";

  async function triggerDailyCompletion() {
    setDailyLoading(true);
    setDailyError(null);
    try {
      const res = await fetch("/api/daily/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: language,
          clicks,
          duration: elapsedSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        let errText = data.error ?? (uiLanguage === "en" ? "Failed to save daily challenge." : "Gagal menyimpan tantangan harian.");
        if (res.status === 401) {
          errText = uiLanguage === "en"
            ? "Please log in on the homepage to record your Daily Streak."
            : "Silakan login di halaman beranda untuk mencatat Streak Harian Anda.";
        }
        setDailyError(errText);
      } else {
        setDailyStreak(data.streak);
        const ptsText = data.pointsEarned > 0 ? ` (+${data.pointsEarned} WikiPoints)` : "";
        setDailyMessage(
          uiLanguage === "en"
            ? (data.streakUpdated
                ? `Daily challenge completed! Your streak increased${ptsText}.`
                : "Daily challenge already completed today.")
            : data.message
        );
      }
    } catch (err) {
      console.error(err);
      setDailyError(
        uiLanguage === "en"
          ? "Failed to connect to the server to save daily challenge."
          : "Gagal menghubungi server untuk menyimpan tantangan harian."
      );
    } finally {
      setDailyLoading(false);
    }
  }

  useEffect(() => {
    if (finished && isDaily) {
      void triggerDailyCompletion();
    }
  }, [finished, isDaily]);

  useEffect(() => {
    if (finished) {
      playVictoryChime();
    }
  }, [finished]);

  const [ctrlFWarning, setCtrlFWarning] = useState(false);
  const [confettiId, setConfettiId] = useState<string>("");

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.loggedIn && data.stats?.equipped_confetti) {
          setConfettiId(data.stats.equipped_confetti);
        }
      })
      .catch(() => {});
  }, []);

  // Blokir Ctrl+F / Cmd+F / Ctrl+G / F3 di mode Solo & Daily Challenge
  useEffect(() => {
    if (finished) return;
    let hideTimer: number | null = null;
    function handleKeyDown(e: KeyboardEvent) {
      const keyLower = e.key.toLowerCase();
      const isSearchShortcut =
        ((e.ctrlKey || e.metaKey) && (keyLower === "f" || keyLower === "g")) ||
        e.key === "F3";
      if (isSearchShortcut) {
        e.preventDefault();
        e.stopPropagation();
        setCtrlFWarning(true);
        if (hideTimer) window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => setCtrlFWarning(false), 3000);
      }
    }
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [finished]);

  const timerRef = useRef<number | null>(null);

  // Timer logic for both modes (used to count time-attack or track duration in free-roam)
  useEffect(() => {
    if (startTime == null || finished) return;

    timerRef.current = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [startTime, finished]);

  // Handle navigation click
  function handleNavigate(article: string) {
    if (finished) return;

    // Avoid double clicks or loops on exact same page
    if (article === currentArticle) return;

    setCurrentArticle(article);
    setClicks((prev) => prev + 1);
    setRoute((prev) => [...prev, article]);

    // Check if player reached the target article
    if (article.toLowerCase() === endArticle.toLowerCase()) {
      setFinished(true);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    }
  }

  // Handle Wikipedia redirects (e.g. from redirect page to target page)
  function handleRedirectResolved(resolvedTitle: string) {
    if (finished) return;

    // Avoid double loops
    if (resolvedTitle === currentArticle) return;

    setCurrentArticle(resolvedTitle);
    
    // Update the last step in the route to the resolved title
    setRoute((prev) => {
      const copy = [...prev];
      if (copy.length > 0) {
        copy[copy.length - 1] = resolvedTitle;
      }
      return copy;
    });

    // Check if player reached the target article
    if (resolvedTitle.toLowerCase() === endArticle.toLowerCase()) {
      setFinished(true);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    }
  }

  function handleRestart() {
    router.push(`/solo?lang=${language}`);
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Generate Wordle / Hopdown style share text
  function handleShare() {
    const todayStr = getWibDateString();
    const header = isDaily
      ? `WikiRace Daily ${todayStr} (${language.toUpperCase()})`
      : `WikiRace Solo (${language.toUpperCase()})`;
    const cleanStart = startArticle.replace(/_/g, " ");
    const cleanEnd = endArticle.replace(/_/g, " ");
    const barCount = Math.min(Math.max(clicks, 1), 10);
    const hopBar = `${"[*]".repeat(barCount)} -> [B]`;

    const shareText = [
      header,
      `${cleanStart} -> ${cleanEnd}`,
      `${uiLanguage === "en" ? "Clicks" : "Klik"}: ${clicks} | ${uiLanguage === "en" ? "Time" : "Waktu"}: ${formatTime(elapsedSeconds)}`,
      hopBar,
      "https://wikiraceid.web.id",
    ].join("\n");

    void navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  // Calculate player performance rating
  function getPerformanceRating() {
    if (estimatedDepth === -1) {
      return uiLanguage === "en" ? "Custom Explorer" : "Penjelajah Kustom";
    }
    if (clicks <= estimatedDepth) {
      return uiLanguage === "en" ? "Perfect! Shortest Route" : "Sempurna! Rute Terpendek";
    }
    if (clicks <= estimatedDepth + 2) {
      return uiLanguage === "en" ? "Efficient Explorer" : "Penjelajah Efisien";
    }
    return uiLanguage === "en" ? "Steady Explorer" : "Penjelajah Tangguh";
  }

  if (!startArticle || !endArticle) {
    return (
      <main className="dot-bg flex min-h-screen items-center justify-center bg-warm-cream px-6">
        <div className="max-w-sm rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-center">
          <p className="text-base font-bold text-charcoal-text">
            {uiLanguage === "en" ? "Invalid practice session. Start from Solo Lobby." : "Sesi latihan tidak valid. Mulai dari Lobby Solo."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/solo")}
            className="mt-4 w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-2.5 text-sm font-black text-charcoal-text transition hover:bg-lime-deep cursor-pointer"
          >
            {uiLanguage === "en" ? "Back to Lobby" : "Kembali ke Lobby"}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-warm-cream">
      {/* Dynamic Confetti Shower */}
      <Confetti active={finished} colors={getConfettiColors(confettiId)} />

      {/* Anti-Cheat Ctrl+F Floating Toast */}
      {ctrlFWarning && (
        <div
          role="alert"
          className="fixed inset-x-0 top-4 z-50 mx-auto max-w-[420px] px-4 pointer-events-none"
        >
          <div className="rounded-full border-2 border-charcoal-text border-b-4 bg-burnt-orange px-4 py-2.5 text-center text-xs font-extrabold text-pure-white shadow-lg">
            {uiLanguage === "en"
              ? "Word search (Ctrl+F) is disabled during the race!"
              : "Pencarian kata (Ctrl+F) dilarang saat bermain!"}
          </div>
        </div>
      )}

      {/* INSTRUMENT HUD PANEL */}
      <header className="sticky top-0 z-30 bg-charcoal-text text-warm-cream shadow-lifted">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between border-b border-very-dark px-4 py-3 md:py-2.5 gap-3">
          {/* Left Block: Exit, Mode Badge */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/solo")}
              className="text-warm-cream/80 hover:text-lime-accent font-bold transition flex items-center gap-1.5"
              style={{ fontSize: "13px" }}
            >
              {uiLanguage === "en" ? "← Exit" : "← Keluar"}
            </button>
            <div className="h-4 w-px bg-very-dark" />
            <AudioToggleWidget dark />
            <div className="h-4 w-px bg-very-dark" />
            <span
              className="px-2 py-0.5 text-[10px] font-black tracking-widest rounded bg-very-dark text-lime-accent uppercase"
            >
              {mode === "time-attack" ? "⏱️ Time Attack" : "🧭 Free Roam"}
            </span>
          </div>

          {/* Center Block: Active Target Indicator */}
          <div className="flex items-center justify-center bg-very-dark px-3 py-1.5 rounded-lg border border-lime-soft/30 max-w-full md:max-w-md overflow-hidden flex-1 md:mx-6">
            <span className="text-[11px] font-bold text-warm-cream/60 uppercase tracking-wide mr-1.5 shrink-0">Target:</span>
            <span className="font-extrabold text-lime-accent text-sm truncate">{endArticle}</span>
          </div>

          {/* Right Block: Counters (Clicks & Time) */}
          <div className="flex items-center justify-end gap-5 font-mono text-sm shrink-0">
            {/* Click Odometer */}
            <div className="flex items-center gap-2">
              <span className="text-warm-cream/50 text-xs uppercase font-sans font-bold">Clicks:</span>
              <span className="bg-very-dark px-2.5 py-1 rounded text-base font-black text-warm-cream border border-very-dark select-none tabular-nums">
                {clicks}
              </span>
            </div>

            {/* Stop watch */}
            <div className="flex items-center gap-2">
              <span className="text-warm-cream/50 text-xs uppercase font-sans font-bold">Time:</span>
              <span className={`bg-very-dark px-2.5 py-1 rounded text-base font-black border select-none tabular-nums ${mode === "time-attack" ? "text-lime-accent border-lime-soft/20" : "text-warm-cream/80 border-very-dark"}`}>
                {formatTime(elapsedSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Accordion Breadcrumb Path Drawer */}
        <details className="group border-t border-very-dark bg-very-dark/50">
          <summary className="flex items-center justify-between px-4 py-1.5 cursor-pointer text-xs font-bold text-warm-cream/60 hover:text-warm-cream select-none transition">
            <span className="flex items-center gap-1.5">
              <span>
                {uiLanguage === "en"
                  ? `Current search path (${route.length} ${route.length === 1 ? "article" : "articles"})`
                  : `Jalur penelusuran saat ini (${route.length} artikel)`}
              </span>
            </span>
            <span className="group-open:rotate-180 transition-transform duration-200">▼</span>
          </summary>
          <div className="px-4 py-3 text-xs bg-very-dark/80 text-warm-cream/90 max-h-24 overflow-y-auto leading-relaxed border-t border-very-dark border-dashed">
            {route.map((art, idx) => (
              <span key={idx}>
                {idx > 0 && <span className="text-lime-accent/50 font-bold mx-1"> ➔ </span>}
                <span className={idx === route.length - 1 ? "text-lime-accent font-extrabold" : ""}>{art}</span>
              </span>
            ))}
          </div>
        </details>
      </header>

      {/* VICTORY SCREEN OVERLAY (Clean Hopdown-aligned card) */}
      {finished && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-charcoal-deep/75 px-4 backdrop-blur-xs">
          <div className="my-8 w-full max-w-[480px] rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-charcoal-text shadow-xl">
            <div className="mb-5 text-center">
              <span className="inline-block rounded-full border border-charcoal-text bg-lime-accent px-3.5 py-1 text-xs font-black text-charcoal-text">
                {getPerformanceRating()}
              </span>
              <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                {uiLanguage === "en" ? "Practice Completed!" : "Latihan Selesai!"}
              </h2>
            </div>

            {isDaily && (
              <div className="mb-5 rounded-xl border border-charcoal-text bg-light-beige/80 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-burnt-orange px-2.5 py-0.5 text-[11px] font-black text-pure-white">
                    {uiLanguage === "en" ? "Daily Challenge" : "Tantangan Harian"}
                  </span>
                  {dailyStreak !== null && (
                    <span className="font-black text-charcoal-text">
                      {dailyStreak} {uiLanguage === "en" ? "Day Streak" : "Hari Streak"}
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  {dailyLoading ? (
                    <span className="font-semibold text-medium-gray">
                      {uiLanguage === "en" ? "Saving progress..." : "Menyimpan rekor..."}
                    </span>
                  ) : dailyError ? (
                    <span className="font-bold text-burnt-orange">{dailyError}</span>
                  ) : dailyMessage ? (
                    <span className="font-bold text-charcoal-text">{dailyMessage}</span>
                  ) : null}
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="mb-5 grid grid-cols-3 gap-2.5 font-mono">
              <div className="rounded-xl border border-warm-gray bg-warm-cream/60 p-3 text-center">
                <span className="block font-sans text-xs font-bold text-medium-gray">
                  {uiLanguage === "en" ? "Clicks" : "Klik"}
                </span>
                <span className="mt-0.5 block text-2xl font-black tabular-nums text-charcoal-text">
                  {clicks}
                </span>
                <span className="text-[11px] text-medium-gray">
                  Min: {estimatedDepth === -1 ? "?" : estimatedDepth}
                </span>
              </div>

              <div className="rounded-xl border border-warm-gray bg-warm-cream/60 p-3 text-center">
                <span className="block font-sans text-xs font-bold text-medium-gray">
                  {uiLanguage === "en" ? "Time" : "Waktu"}
                </span>
                <span className="mt-0.5 block text-2xl font-black tabular-nums text-charcoal-text">
                  {formatTime(elapsedSeconds)}
                </span>
                <span className="text-[11px] text-medium-gray">
                  {uiLanguage === "en" ? "elapsed" : "durasi"}
                </span>
              </div>

              <div className="rounded-xl border border-warm-gray bg-warm-cream/60 p-3 text-center">
                <span className="block font-sans text-xs font-bold text-medium-gray">
                  {uiLanguage === "en" ? "Pace" : "Rata-rata"}
                </span>
                <span className="mt-0.5 block text-2xl font-black tabular-nums text-charcoal-text">
                  {(elapsedSeconds / Math.max(clicks, 1)).toFixed(1)}s
                </span>
                <span className="text-[11px] text-medium-gray">
                  {uiLanguage === "en" ? "per click" : "per klik"}
                </span>
              </div>
            </div>

            {/* Path History */}
            <div className="mb-5 rounded-xl border border-warm-gray bg-warm-cream/40 p-3.5 text-xs">
              <span className="mb-2 block font-bold text-medium-gray">
                {uiLanguage === "en" ? "Path History" : "Riwayat Jalur"} ({route.length})
              </span>
              <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto">
                {route.map((art, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
                        idx === route.length - 1
                          ? "bg-lime-accent text-charcoal-text"
                          : "bg-light-beige text-charcoal-text"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span
                      className={`truncate ${
                        idx === route.length - 1 ? "font-black text-charcoal-text" : "font-medium text-medium-gray"
                      }`}
                    >
                      {art.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {copied && (
              <div className="mb-4 rounded-xl bg-lime-accent px-4 py-2 text-center text-xs font-extrabold text-charcoal-text">
                {uiLanguage === "en" ? "Copied to clipboard!" : "Disalin ke clipboard!"}
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleShare}
                className="flex-1 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-2.5 text-xs font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
              >
                {uiLanguage === "en" ? "Share" : "Bagikan"}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-2.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
              >
                {uiLanguage === "en" ? "Play Again" : "Main Lagi"}
              </button>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex-1 rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-2.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
              >
                {uiLanguage === "en" ? "Home" : "Beranda"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wikipedia Render Area */}
      <div className="flex flex-1 flex-col px-4 py-6 lg:px-8">
        <WikiArticle
          currentArticle={currentArticle}
          endArticle={endArticle}
          language={language}
          onNavigate={handleNavigate}
          uiLanguage={uiLanguage}
          onRedirectResolved={handleRedirectResolved}
        />
      </div>
    </main>
  );
}

export default function SoloPlayPage() {
  const uiLanguage = useUiLang();
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-warm-cream px-6">
          <div className="text-center">
            <div
              className="border-charcoal-text border-t-transparent animate-spin w-8 h-8 mx-auto mb-3"
              style={{ borderWidth: 4, borderRadius: "50%" }}
            />
            <p className="text-charcoal-text font-bold" style={{ fontSize: "16px" }}>
              {uiLanguage === "en" ? "Loading..." : "Memuat..."}
            </p>
          </div>
        </main>
      }
    >
      <SoloPlayContent />
    </Suspense>
  );
}