"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { WikiLanguage } from "@/lib/types";
import { LANGUAGE_OPTIONS, searchArticles } from "@/lib/wikipedia";
import { SOLO_THEMES, SoloTheme } from "@/lib/solo-curated";
import { getSavedLanguage, saveLanguage } from "@/lib/client-id";
import { playCountdownBeep, unlockRaceAudio } from "@/lib/race-audio";
import { useUiLang } from "@/lib/use-ui-lang";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Flask,
  GameController,
  Globe,
  Palette,
  Timer,
} from "@phosphor-icons/react";
import AudioToggleWidget from "@/components/AudioToggleWidget";
import LanguageToggle from "@/components/LanguageToggle";

type SoloMode = "time-attack" | "free-roam";
type SelectionModule = "curated" | "wild" | "custom";

function SoloPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uiLang = useUiLang();

  const [wikiLanguage, setWikiLanguage] = useState<WikiLanguage>("id");
  const isEn = uiLang === "en";

  useEffect(() => {
    const param = searchParams.get("lang");
    if (param === "en" || param === "id") {
      setWikiLanguage(param);
    } else {
      setWikiLanguage(getSavedLanguage());
    }
  }, [searchParams]);

  const [activeModule, setActiveModule] = useState<SelectionModule>("curated");
  const [selectedMode, setSelectedMode] = useState<SoloMode>("time-attack");
  const [selectedTheme, setSelectedTheme] = useState<Exclude<SoloTheme, "all">>("history-geo");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [startSuggestions, setStartSuggestions] = useState<string[]>([]);
  const [endSuggestions, setEndSuggestions] = useState<string[]>([]);
  const [showStartSuggest, setShowStartSuggest] = useState(false);
  const [showEndSuggest, setShowEndSuggest] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<{
    startArticle: string;
    endArticle: string;
    estimatedDepth: number;
  } | null>(null);
  const [countdown, setCountdown] = useState<number | string | null>(null);

  useEffect(() => {
    if (customStart.trim().length < 2) {
      setStartSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setStartSuggestions(await searchArticles(customStart, wikiLanguage));
      } catch {
        setStartSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [customStart, wikiLanguage]);

  useEffect(() => {
    if (customEnd.trim().length < 2) {
      setEndSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setEndSuggestions(await searchArticles(customEnd, wikiLanguage));
      } catch {
        setEndSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [customEnd, wikiLanguage]);

  async function handleGenerateChallenge() {
    setLoading(true);
    setError(null);
    setPreviewResult(null);

    if (activeModule === "custom") {
      if (!customStart.trim()) {
        setError(isEn ? "Please enter a custom start article." : "Masukkan artikel awal kustom.");
        setLoading(false);
        return;
      }
      if (!customEnd.trim()) {
        setError(isEn ? "Please enter a custom target article." : "Masukkan artikel target kustom.");
        setLoading(false);
        return;
      }
      if (customStart.trim().toLowerCase() === customEnd.trim().toLowerCase()) {
        setError(
          isEn
            ? "Start and target articles cannot be the same."
            : "Artikel awal dan akhir tidak boleh sama.",
        );
        setLoading(false);
        return;
      }
    }

    try {
      const themeParam = activeModule === "curated" ? selectedTheme : "all";
      const queryParams = new URLSearchParams({
        lang: wikiLanguage,
        theme: themeParam,
        difficulty,
      });
      if (activeModule === "custom") {
        queryParams.append("start", customStart.trim());
        queryParams.append("end", customEnd.trim());
      }

      const res = await fetch(`/api/solo/generate?${queryParams.toString()}`);
      const data = await res.json();

      if (!res.ok || data.error) {
        setError(
          data.error ??
            (isEn ? "Failed to generate articles. Retry." : "Gagal membuat rute. Coba lagi."),
        );
        setLoading(false);
        return;
      }

      setPreviewResult({
        startArticle: data.startArticle,
        endArticle: data.endArticle,
        estimatedDepth: data.estimatedDepth,
      });
      setLoading(false);
    } catch {
      setError(isEn ? "Could not connect to the server." : "Tidak bisa terhubung ke server.");
      setLoading(false);
    }
  }

  function handleStartGame() {
    if (!previewResult) return;

    let count = 3;
    setCountdown(count);
    void unlockRaceAudio();
    playCountdownBeep("3");

    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        playCountdownBeep(String(count) as "3" | "2" | "1");
      } else if (count === 0) {
        setCountdown("GO!");
        playCountdownBeep("GO");
      } else {
        clearInterval(timer);
        router.push(
          `/solo/play?start=${encodeURIComponent(previewResult.startArticle)}&end=${encodeURIComponent(previewResult.endArticle)}&mode=${selectedMode}&lang=${wikiLanguage}&depth=${previewResult.estimatedDepth}`,
        );
      }
    }, 700);
  }

  return (
    <main className="dot-bg relative flex min-h-screen flex-col bg-warm-cream px-4 pb-20 sm:px-6">
      {/* Countdown overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-charcoal-deep/90 text-warm-cream backdrop-blur-md">
          <div className="text-center">
            <p className="mb-2 text-lg font-extrabold uppercase tracking-widest text-lime-accent">
              {selectedMode === "time-attack" ? "Time Attack" : "Free Roam"}
            </p>
            <h2
              className="font-black text-lime-accent"
              style={{ fontSize: "clamp(80px, 15vw, 144px)", lineHeight: 1 }}
            >
              {countdown}
            </h2>
            <p className="mx-auto mt-4 max-w-xs text-sm text-warm-cream/75">
              {isEn
                ? "Get ready to jump from link to link!"
                : "Bersiaplah melompat dari tautan ke tautan!"}
            </p>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[600px] items-center justify-between gap-3 py-4 sm:py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>{isEn ? "Home" : "Beranda"}</span>
        </Link>

        <div className="flex items-center gap-2">
          <AudioToggleWidget />
          <LanguageToggle />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[600px] flex-col gap-6 pt-2">
        <div className="text-center">
          <h1 className="text-3xl font-black tracking-tight text-charcoal-text sm:text-4xl">
            {isEn ? "Solo Practice" : "Latihan Solo"}
          </h1>
          <p className="mt-1.5 text-sm font-medium text-medium-gray">
            {isEn
              ? "Sharpen your Wikipedia speedrun routes at your own pace."
              : "Latih kecepatan navigasi Wikipedia secara santai tanpa lawan."}
          </p>
        </div>

        {previewResult ? (
          <section className="flex flex-col gap-5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6">
            <div className="text-center">
              <span className="inline-block rounded-full border border-charcoal-text bg-lime-accent px-3.5 py-1 text-xs font-extrabold text-charcoal-text">
                {isEn ? "Practice Route Ready" : "Rute Latihan Siap"}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-warm-gray bg-warm-cream/70 p-4 sm:flex-row">
              <div className="min-w-0 flex-1 text-center">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Start" : "Awal"}
                </span>
                <p className="mt-0.5 truncate text-base font-black text-charcoal-text">
                  {previewResult.startArticle.replace(/_/g, " ")}
                </p>
              </div>
              <ArrowRight size={18} weight="bold" className="shrink-0 text-medium-gray" />
              <div className="min-w-0 flex-1 text-center">
                <span className="text-xs font-bold text-medium-gray">
                  {isEn ? "Target" : "Target"}
                </span>
                <p className="mt-0.5 truncate text-base font-black text-charcoal-text underline decoration-lime-accent decoration-2 underline-offset-4">
                  {previewResult.endArticle.replace(/_/g, " ")}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-bold text-medium-gray">
              <span>
                {isEn ? "Est. depth:" : "Estimasi rute:"}{" "}
                <strong className="text-charcoal-text">
                  {previewResult.estimatedDepth === -1
                    ? isEn
                      ? "Custom"
                      : "Kustom"
                    : `~${previewResult.estimatedDepth} ${isEn ? "clicks" : "klik"}`}
                </strong>
              </span>
              <span>
                {selectedMode === "time-attack" ? "Time Attack" : "Free Roam"} •{" "}
                {wikiLanguage.toUpperCase()}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleStartGame}
                className="flex-1 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
              >
                {isEn ? "Start Practice" : "Mulai Latihan"}
              </button>
              <button
                type="button"
                onClick={() => setPreviewResult(null)}
                className="rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white px-5 py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
              >
                {isEn ? "Change Setup" : "Ubah"}
              </button>
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6">
            {/* 1. Preset Type */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-medium-gray">
                {isEn ? "Route Preset" : "Preset Rute"}
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-light-beige p-1">
                {(
                  [
                    { id: "curated", label: isEn ? "Popular" : "Populer" },
                    { id: "wild", label: isEn ? "Random" : "Acak" },
                    { id: "custom", label: isEn ? "Custom" : "Kustom" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(tab.id);
                      setError(null);
                    }}
                    className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      activeModule === tab.id
                        ? "border border-charcoal-text bg-pure-white text-charcoal-text shadow-xs"
                        : "text-medium-gray hover:text-charcoal-text"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Curated Themes */}
            {activeModule === "curated" && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {SOLO_THEMES.filter((t) => t.value !== "all").map((themeItem) => {
                    const active = selectedTheme === themeItem.value;
                    return (
                      <button
                        key={themeItem.value}
                        type="button"
                        onClick={() => setSelectedTheme(themeItem.value as Exclude<SoloTheme, "all">)}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 p-3 text-center transition cursor-pointer ${
                          active
                            ? "border-charcoal-text bg-lime-accent/35 font-black text-charcoal-text"
                            : "border-warm-gray bg-warm-cream/40 font-bold text-charcoal-text hover:bg-light-beige"
                        }`}
                      >
                        {themeItem.value === "history-geo" && <Globe size={20} weight="bold" />}
                        {themeItem.value === "pop-culture" && <Palette size={20} weight="bold" />}
                        {themeItem.value === "science-tech" && <Flask size={20} weight="bold" />}
                        {themeItem.value === "sports-games" && <GameController size={20} weight="bold" />}
                        {themeItem.value === "general" && <BookOpen size={20} weight="bold" />}
                        <span className="text-xs">
                          {isEn ? themeItem.labelEn : themeItem.labelId}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Wild Info */}
            {activeModule === "wild" && (
              <p className="rounded-xl border border-warm-gray bg-light-beige/60 p-3.5 text-xs leading-relaxed text-medium-gray">
                {isEn
                  ? "Picks a completely random starting article from Wikipedia. Great for unexpected paths."
                  : "Memilih artikel awal secara acak total dari Wikipedia. Cocok untuk tantangan tak terduga."}
              </p>
            )}

            {/* Difficulty (shared between Curated & Wild) */}
            {activeModule !== "custom" && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-medium-gray">
                  {isEn ? "Difficulty" : "Tingkat Kesulitan"}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as const).map((level) => {
                    const active = difficulty === level;
                    const label =
                      level === "easy"
                        ? isEn
                          ? "Easy"
                          : "Mudah"
                        : level === "hard"
                          ? isEn
                            ? "Hard"
                            : "Sulit"
                          : isEn
                            ? "Medium"
                            : "Sedang";
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setDifficulty(level)}
                        className={`rounded-full border-2 py-2 text-xs font-extrabold transition cursor-pointer ${
                          active
                            ? "border-charcoal-text bg-charcoal-text text-lime-accent"
                            : "border-warm-gray bg-pure-white text-charcoal-text hover:bg-light-beige"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Custom Inputs */}
            {activeModule === "custom" && (
              <div className="flex flex-col gap-3.5">
                <div className="relative flex flex-col gap-1">
                  <label htmlFor="customStart" className="text-xs font-bold text-charcoal-text/80">
                    {isEn ? "Start Article" : "Artikel Awal"}
                  </label>
                  <input
                    id="customStart"
                    type="text"
                    value={customStart}
                    onChange={(e) => {
                      setCustomStart(e.target.value);
                      setShowStartSuggest(true);
                    }}
                    onFocus={() => setShowStartSuggest(true)}
                    onBlur={() => setTimeout(() => setShowStartSuggest(false), 200)}
                    placeholder={isEn ? "e.g. Cat" : "Contoh: Kucing"}
                    className="pd-input bg-pure-white text-sm font-semibold"
                    autoComplete="off"
                  />
                  {showStartSuggest && startSuggestions.length > 0 && (
                    <ul className="absolute top-full right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto rounded-xl border-2 border-charcoal-text bg-pure-white shadow-lg">
                      {startSuggestions.map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              setCustomStart(s);
                              setStartSuggestions([]);
                            }}
                            className="w-full border-b border-warm-gray/60 px-3.5 py-2 text-left text-xs font-bold text-charcoal-text hover:bg-lime-accent/30 last:border-0"
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative flex flex-col gap-1">
                  <label htmlFor="customEnd" className="text-xs font-bold text-charcoal-text/80">
                    {isEn ? "Target Article" : "Artikel Target"}
                  </label>
                  <input
                    id="customEnd"
                    type="text"
                    value={customEnd}
                    onChange={(e) => {
                      setCustomEnd(e.target.value);
                      setShowEndSuggest(true);
                    }}
                    onFocus={() => setShowEndSuggest(true)}
                    onBlur={() => setTimeout(() => setShowEndSuggest(false), 200)}
                    placeholder={isEn ? "e.g. World War II" : "Contoh: Perang Dunia II"}
                    className="pd-input bg-pure-white text-sm font-semibold"
                    autoComplete="off"
                  />
                  {showEndSuggest && endSuggestions.length > 0 && (
                    <ul className="absolute top-full right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto rounded-xl border-2 border-charcoal-text bg-pure-white shadow-lg">
                      {endSuggestions.map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              setCustomEnd(s);
                              setEndSuggestions([]);
                            }}
                            className="w-full border-b border-warm-gray/60 px-3.5 py-2 text-left text-xs font-bold text-charcoal-text hover:bg-lime-accent/30 last:border-0"
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* 2. Mode & Wikipedia Language */}
            <div className="grid grid-cols-1 gap-3 border-t border-warm-gray pt-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedMode("time-attack")}
                disabled={loading}
                className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                  selectedMode === "time-attack"
                    ? "border-charcoal-text bg-lime-accent/30"
                    : "border-warm-gray bg-pure-white hover:bg-light-beige"
                }`}
              >
                <Timer size={22} weight="bold" className="mt-0.5 shrink-0" />
                <div>
                  <span className="block text-xs font-black">Time Attack</span>
                  <span className="mt-0.5 block text-[11px] text-medium-gray">
                    {isEn ? "Timed speedrun." : "Balapan pakai timer."}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode("free-roam")}
                disabled={loading}
                className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                  selectedMode === "free-roam"
                    ? "border-charcoal-text bg-lime-accent/30"
                    : "border-warm-gray bg-pure-white hover:bg-light-beige"
                }`}
              >
                <Compass size={22} weight="bold" className="mt-0.5 shrink-0" />
                <div>
                  <span className="block text-xs font-black">Free Roam</span>
                  <span className="mt-0.5 block text-[11px] text-medium-gray">
                    {isEn ? "Focus on fewest clicks." : "Santai, fokus klik sedikit."}
                  </span>
                </div>
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-1 rounded-xl border border-warm-gray bg-light-beige p-1"
              role="radiogroup"
              aria-label={isEn ? "Wikipedia Language" : "Bahasa Wikipedia"}
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.value === wikiLanguage;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setWikiLanguage(opt.value);
                      saveLanguage(opt.value);
                      setCustomStart("");
                      setCustomEnd("");
                    }}
                    disabled={loading}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                      active
                        ? "bg-charcoal-text text-warm-cream shadow-xs"
                        : "text-charcoal-text hover:bg-warm-cream/60"
                    }`}
                  >
                    <span aria-hidden="true">{opt.flag}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleGenerateChallenge}
              disabled={loading}
              className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3.5 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? isEn
                  ? "Generating route..."
                  : "Menyiapkan rute..."
                : isEn
                  ? "Generate Practice Route"
                  : "Siapkan Rute Latihan"}
            </button>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-3.5 py-2.5 text-xs font-bold text-burnt-orange"
              >
                {error}
              </div>
            )}
          </section>
        )}

        {/* Compact Guide Card */}
        <section className="rounded-2xl border border-warm-gray bg-pure-white p-5 text-charcoal-text">
          <h2 className="text-sm font-black">
            {isEn ? "About Solo Mode" : "Tentang Mode Solo"}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-medium-gray">
            {isEn
              ? "Practice navigating Wikipedia without affecting your Ranked ELO. Use Time Attack to train speed, or Free Roam to discover the shortest link path."
              : "Latih navigasi Wikipedia tanpa memengaruhi skor ELO Ranked. Gunakan Time Attack untuk melatih kecepatan, atau Free Roam untuk mencari jalur klik paling hemat."}
          </p>
        </section>
      </div>
    </main>
  );
}

export default function SoloPage() {
  return (
    <Suspense
      fallback={
        <main className="dot-bg flex min-h-screen items-center justify-center bg-warm-cream px-6">
          <p className="text-sm font-bold text-charcoal-text">Loading...</p>
        </main>
      }
    >
      <SoloPageContent />
    </Suspense>
  );
}
