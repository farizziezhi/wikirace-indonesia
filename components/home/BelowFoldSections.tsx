"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CaretDown, Fire, Trophy } from "@phosphor-icons/react";
import { getNameColorClass } from "@/lib/cosmetics";
import PlayerAvatar from "@/components/PlayerAvatar";

export interface LeaderboardEntry {
  username: string;
  elo: number;
  games_played: number;
  wins: number;
  equipped_avatar?: string;
  equipped_frame?: string;
  equipped_name_color?: string;
}

export interface DailyLeaderboardEntry {
  username: string;
  clicks: number;
  duration: number;
  completed_at: number;
  equipped_avatar?: string;
  equipped_frame?: string;
  equipped_name_color?: string;
}

export interface DonatorEntry {
  id: string | number;
  name: string;
}

interface BelowFoldSectionsProps {
  uiLang: "id" | "en";
  wikiLang: "id" | "en";
  isLoggedIn: boolean;
  leaderboard: LeaderboardEntry[];
  leaderboardLoading: boolean;
  dailyLeaderboard: DailyLeaderboardEntry[];
  dailyLeaderboardLoading: boolean;
  dailyTotalPlayers: number;
  topDonators: DonatorEntry[];
  onOpenRegister: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function BelowFoldSections({
  uiLang,
  wikiLang,
  isLoggedIn,
  leaderboard,
  leaderboardLoading,
  dailyLeaderboard,
  dailyLeaderboardLoading,
  dailyTotalPlayers,
  topDonators,
  onOpenRegister,
}: BelowFoldSectionsProps) {
  const [boardTab, setBoardTab] = useState<"daily" | "ranked">("daily");
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);
  const isEn = uiLang === "en";
  const visibleLeaderboard = showAllLeaderboard ? leaderboard : leaderboard.slice(0, 5);
  const visibleDaily = showAllLeaderboard ? dailyLeaderboard : dailyLeaderboard.slice(0, 5);

  const steps = isEn
    ? [
        {
          n: 1,
          title: "Pick a mode",
          body: "Jump into Today's Challenge, Ranked 1v1, Party with friends, or Solo practice.",
        },
        {
          n: 2,
          title: "Click links only",
          body: "Navigate from Article A to Article B using only blue hyperlinks inside Wikipedia.",
        },
        {
          n: 3,
          title: "Fastest wins",
          body: "Reach the target first to climb the global ELO leaderboard. No Ctrl+F or search bar.",
        },
      ]
    : [
        {
          n: 1,
          title: "Pilih mode",
          body: "Main Tantangan Harian, Ranked 1v1, Mabar bareng teman, atau Latihan Solo.",
        },
        {
          n: 2,
          title: "Klik tautan saja",
          body: "Berpindah dari artikel A ke artikel B hanya lewat link biru di dalam Wikipedia.",
        },
        {
          n: 3,
          title: "Tercepat menang",
          body: "Sampai target duluan untuk naikkan skor ELO global. Dilarang pakai Ctrl+F atau kolom cari.",
        },
      ];

  const faqs = isEn
    ? [
        {
          q: "Is WikiRace Indonesia free to play?",
          a: "Yes, WikiRace Indonesia is 100% free with no paywalls or hidden fees.",
        },
        {
          q: "Does it support English Wikipedia routes?",
          a: "Yes. Switch the Wikipedia Language option to English inside any game mode to race on the global English Wikipedia.",
        },
        {
          q: "How does the ELO rating system work?",
          a: "Winning in Ranked matchmaking increases your ELO rating, while losing decreases it. The global leaderboard ranks players by highest ELO.",
        },
      ]
    : [
        {
          q: "Apakah WikiRace Indonesia gratis dimainkan?",
          a: "Ya, WikiRace Indonesia 100% gratis dimainkan selamanya tanpa biaya tersembunyi.",
        },
        {
          q: "Apakah mendukung rute Wikipedia Bahasa Inggris?",
          a: "Tentu. Ganti pilihan Bahasa Wikipedia ke English di menu mode bermain untuk bertanding di Wikipedia global.",
        },
        {
          q: "Bagaimana sistem penentuan peringkat ELO dihitung?",
          a: "Setiap kali menang di mode Ranked multiplayer, rating ELO naik; jika kalah, ELO turun. Papan peringkat diurutkan dari ELO tertinggi.",
        },
      ];

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-12 pt-16 pb-16 sm:pt-24">
      {/* ===== 1. Tabbed Leaderboard Card (Hopdown style: Daily | Ranked) ===== */}
      <section
        aria-labelledby="leaderboard-heading"
        className="overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white"
      >
        <div className="border-b border-warm-gray px-5 pt-4 pb-3">
          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label={isEn ? "Leaderboard mode" : "Mode papan peringkat"}
            className="mb-3.5 grid grid-cols-2 gap-1 rounded-xl bg-light-beige p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={boardTab === "daily"}
              onClick={() => {
                setBoardTab("daily");
                setShowAllLeaderboard(false);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                boardTab === "daily"
                  ? "border border-charcoal-text bg-pure-white text-charcoal-text shadow-xs"
                  : "text-medium-gray hover:text-charcoal-text"
              }`}
            >
              <Fire size={14} weight="fill" className="text-burnt-orange" />
              <span>{isEn ? "Daily" : "Harian"}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={boardTab === "ranked"}
              onClick={() => {
                setBoardTab("ranked");
                setShowAllLeaderboard(false);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                boardTab === "ranked"
                  ? "border border-charcoal-text bg-pure-white text-charcoal-text shadow-xs"
                  : "text-medium-gray hover:text-charcoal-text"
              }`}
            >
              <Trophy size={14} weight="bold" />
              <span>Ranked ELO</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="leaderboard-heading" className="text-base font-black text-charcoal-text">
                {boardTab === "daily"
                  ? isEn
                    ? "Today's Daily"
                    : "Tantangan Hari Ini"
                  : isEn
                    ? "Global Ranked"
                    : "Papan Peringkat Ranked"}
              </h2>
              <p className="mt-0.5 text-xs text-medium-gray">
                {boardTab === "daily"
                  ? isEn
                    ? `${dailyTotalPlayers} runners (${wikiLang.toUpperCase()}) • first daily run counts`
                    : `${dailyTotalPlayers} pelari (${wikiLang.toUpperCase()}) • percobaan pertama dihitung`
                  : isEn
                    ? "Ranked ELO standings"
                    : "Klasemen ELO mode Ranked"}
              </p>
            </div>
            <span className="rounded-full bg-light-beige px-2.5 py-1 text-xs font-extrabold text-charcoal-text">
              {boardTab === "daily" ? (isEn ? "CLICKS" : "KLIK") : "ELO"}
            </span>
          </div>
        </div>

        <div className="px-5 py-2">
          {boardTab === "daily" ? (
            dailyLeaderboardLoading ? (
              <div className="py-8 text-center text-xs font-semibold text-medium-gray animate-pulse">
                {isEn ? "Loading today's runs..." : "Memuat hasil hari ini..."}
              </div>
            ) : dailyLeaderboard.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-medium-gray">
                {isEn
                  ? "No finishers yet today. Be the first!"
                  : "Belum ada yang menyelesaikan hari ini. Jadilah yang pertama!"}
              </div>
            ) : (
              <>
                <ul className="divide-y divide-warm-gray/70">
                  {visibleDaily.map((entry, idx) => (
                    <li
                      key={entry.username}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-right font-mono text-xs font-bold tabular-nums text-medium-gray">
                          {idx + 1}
                        </span>
                        <PlayerAvatar
                          username={entry.username}
                          avatarId={entry.equipped_avatar}
                          frameId={entry.equipped_frame}
                          size="sm"
                          fallbackBgClass={
                            idx === 0
                              ? "bg-lime-accent text-charcoal-text"
                              : idx === 1
                                ? "bg-light-beige text-charcoal-text"
                                : idx === 2
                                  ? "bg-burnt-orange/20 text-charcoal-text"
                                  : "bg-warm-cream text-charcoal-text"
                          }
                        />
                        <Link
                          href={`/profile/${entry.username}`}
                          className={`truncate font-bold hover:underline ${
                            getNameColorClass(entry.equipped_name_color) || "text-charcoal-text"
                          }`}
                        >
                          {entry.username}
                        </Link>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="font-mono text-xs font-semibold text-medium-gray">
                          {formatDuration(entry.duration)}
                        </span>
                        <span className="min-w-[56px] text-right font-extrabold text-charcoal-text">
                          {entry.clicks} {isEn ? "clks" : "klik"}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                {dailyLeaderboard.length > 5 && (
                  <div className="border-t border-warm-gray/70 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllLeaderboard((v) => !v)}
                      className="text-xs font-bold text-medium-gray transition hover:text-charcoal-text cursor-pointer"
                    >
                      {showAllLeaderboard
                        ? isEn
                          ? "Show top 5"
                          : "Tampilkan 5 teratas"
                        : isEn
                          ? `Show all (${dailyLeaderboard.length})`
                          : `Lihat semua (${dailyLeaderboard.length})`}
                    </button>
                  </div>
                )}
              </>
            )
          ) : leaderboardLoading ? (
            <div className="py-8 text-center text-xs font-semibold text-medium-gray animate-pulse">
              {isEn ? "Loading standings..." : "Memuat klasemen..."}
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-medium-gray">
              {isEn ? "No ranked matches yet." : "Belum ada data peringkat."}
            </div>
          ) : (
            <>
              <ul className="divide-y divide-warm-gray/70">
                {visibleLeaderboard.map((entry, idx) => (
                  <li
                    key={entry.username}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-5 text-right font-mono text-xs font-bold tabular-nums text-medium-gray">
                        {idx + 1}
                      </span>
                      <PlayerAvatar
                        username={entry.username}
                        avatarId={entry.equipped_avatar}
                        frameId={entry.equipped_frame}
                        size="sm"
                        fallbackBgClass={
                          idx === 0
                            ? "bg-lime-accent text-charcoal-text"
                            : idx === 1
                              ? "bg-light-beige text-charcoal-text"
                              : idx === 2
                                ? "bg-burnt-orange/20 text-charcoal-text"
                                : "bg-warm-cream text-charcoal-text"
                        }
                      />
                      <Link
                        href={`/profile/${entry.username}`}
                        className={`truncate font-bold hover:underline ${
                          getNameColorClass(entry.equipped_name_color) || "text-charcoal-text"
                        }`}
                      >
                        {entry.username}
                      </Link>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 tabular-nums">
                      <span className="text-xs font-semibold text-medium-gray">
                        {entry.wins} W
                      </span>
                      <span className="min-w-[56px] text-right font-extrabold text-charcoal-text">
                        {entry.elo}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              {leaderboard.length > 5 && (
                <div className="border-t border-warm-gray/70 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllLeaderboard((v) => !v)}
                    className="text-xs font-bold text-medium-gray transition hover:text-charcoal-text cursor-pointer"
                  >
                    {showAllLeaderboard
                      ? isEn
                        ? "Show top 5"
                        : "Tampilkan 5 teratas"
                      : isEn
                        ? `Show all (${leaderboard.length})`
                        : `Lihat semua (${leaderboard.length})`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {!isLoggedIn && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-warm-gray bg-light-beige/70 px-5 py-3.5">
            <span className="text-xs font-semibold text-charcoal-text/80">
              {isEn
                ? "Sign up to save scores, earn WikiPoints & join the leaderboard."
                : "Daftar untuk simpan skor, dapat WikiPoints & masuk papan peringkat."}
            </span>
            <button
              type="button"
              onClick={onOpenRegister}
              className="rounded-full border-2 border-charcoal-text bg-lime-accent px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep cursor-pointer"
            >
              {isEn ? "Sign up" : "Daftar"}
            </button>
          </div>
        )}
      </section>

      {/* ===== 2. How to Play (Single responsive section) ===== */}
      <section aria-labelledby="howto-heading" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="howto-heading" className="text-base font-black text-charcoal-text">
            {isEn ? "How to play" : "Cara main"}
          </h2>
          <Link
            href="/guide"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal-text/80 transition hover:text-charcoal-text hover:underline"
          >
            <BookOpen size={14} weight="bold" />
            <span>{isEn ? "Full guide" : "Pedoman lengkap"}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.n}
              className="rounded-2xl border border-warm-gray bg-pure-white p-4"
            >
              <span className="mb-2.5 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-lime-accent font-mono text-xs font-black text-charcoal-text">
                {step.n}
              </span>
              <h3 className="text-sm font-extrabold text-charcoal-text">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-medium-gray">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== 3. Top Supporters / Donators Card ===== */}
      <section
        aria-labelledby="supporters-heading"
        className="overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white"
      >
        <div className="flex items-center justify-between border-b border-warm-gray px-5 py-4">
          <h2 id="supporters-heading" className="text-base font-black text-charcoal-text">
            {isEn ? "Top Supporters" : "Donatur Teratas"}
          </h2>
          <Link
            href="/donatur"
            className="inline-flex items-center gap-1 text-xs font-bold text-charcoal-text hover:underline"
          >
            <span>Hall of Fame</span>
            <ArrowRight size={13} weight="bold" />
          </Link>
        </div>

        <ul className="divide-y divide-warm-gray/70 px-5 py-2 text-sm">
          <li className="flex items-center justify-between py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-charcoal-text">farizziezhi</span>
              <span className="rounded-full bg-charcoal-text px-2 py-0.5 text-[11px] font-bold text-lime-accent">
                Dev
              </span>
            </div>
            <span className="text-xs font-semibold text-medium-gray">Creator</span>
          </li>
          {topDonators.length === 0 ? (
            <li className="py-3 text-xs text-medium-gray">
              {isEn ? "Be the first supporter on the wall." : "Jadilah donatur pertama."}
            </li>
          ) : (
            topDonators.slice(0, 5).map((d, idx) => (
              <li key={d.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 font-mono text-xs font-bold text-medium-gray">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-charcoal-text">{d.name}</span>
                </div>
                <span className="rounded-full bg-light-beige px-2 py-0.5 text-[11px] font-bold text-charcoal-text">
                  Supporter
                </span>
              </li>
            ))
          )}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-warm-gray bg-light-beige/70 px-5 py-3.5">
          <span className="text-xs font-semibold text-charcoal-text/80">
            {isEn ? "Help keep the WikiRace server running." : "Bantu server WikiRace tetap aktif."}
          </span>
          <a
            href="https://saweria.co/WikiRace"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border-2 border-charcoal-text bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-accent"
          >
            Saweria
          </a>
        </div>
      </section>

      {/* ===== 4. About & FAQ (Compact Accordion for SEO + Cleanliness) ===== */}
      <section aria-labelledby="about-heading" className="flex flex-col gap-4">
        <div className="rounded-2xl border border-warm-gray bg-pure-white p-5">
          <h2 id="about-heading" className="text-base font-black text-charcoal-text">
            {isEn ? "About WikiRace Indonesia" : "Tentang WikiRace Indonesia"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-medium-gray">
            {isEn ? (
              <>
                WikiRace Indonesia (also known as the <strong>Wikipedia Game</strong> or{" "}
                <strong>Wiki Speedrun</strong>) is a free online game where players race from a
                starting Wikipedia article to a target article using only blue hyperlinks. Available
                in Indonesian and English Wikipedia, with Ranked ELO, Party rooms, Relay mode, and
                Daily Challenges.
              </>
            ) : (
              <>
                WikiRace Indonesia (dikenal juga sebagai <strong>Wikipedia Game</strong> atau{" "}
                <strong>Wiki Speedrun</strong>) adalah permainan edukatif gratis di mana pemain
                berlomba dari satu artikel Wikipedia ke artikel target hanya lewat tautan biru.
                Mendukung Wikipedia Bahasa Indonesia dan Inggris, Ranked ELO, Mabar, Estafet, dan
                Tantangan Harian.
              </>
            )}
          </p>

          <div className="mt-4 divide-y divide-warm-gray/80 border-t border-warm-gray/80">
            {faqs.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-charcoal-text">
                  <span>{item.q}</span>
                  <CaretDown
                    size={16}
                    weight="bold"
                    className="shrink-0 text-medium-gray transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-medium-gray">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 5. Clean Footer ===== */}
      <footer className="flex flex-col items-center gap-3 pt-2 text-center text-xs text-medium-gray">
        <p>
          {isEn ? "Made by " : "Dibuat oleh "}
          <a
            href="https://www.muhfarizzi.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-charcoal-text underline underline-offset-2 hover:text-lime-soft"
          >
            @farizziezhi
          </a>
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-semibold">
          <Link href="/guide" className="hover:text-charcoal-text hover:underline">
            {isEn ? "Guide" : "Pedoman"}
          </Link>
          <Link href="/blog" className="hover:text-charcoal-text hover:underline">
            Blog
          </Link>
          <Link href="/about" className="hover:text-charcoal-text hover:underline">
            {isEn ? "About" : "Tentang"}
          </Link>
          <Link href="/tim" className="hover:text-charcoal-text hover:underline">
            {isEn ? "Developer" : "Pengembang"}
          </Link>
          <Link href="/contact" className="hover:text-charcoal-text hover:underline">
            {isEn ? "Contact" : "Kontak"}
          </Link>
          <Link href="/privacy" className="hover:text-charcoal-text hover:underline">
            {isEn ? "Privacy" : "Privasi"}
          </Link>
          <Link href="/terms" className="hover:text-charcoal-text hover:underline">
            {isEn ? "Terms" : "Syarat"}
          </Link>
          <Link href="/disclaimer" className="hover:text-charcoal-text hover:underline">
            Disclaimer
          </Link>
        </nav>
      </footer>
    </div>
  );
}
