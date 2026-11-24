"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { computeResultBadges, type AchievementBadge } from "@/lib/achievements";
import { avatarColor, initials } from "@/lib/avatar";
import { getConfettiColors, getNameColorClass } from "@/lib/cosmetics";
import type { Player, Room, RouteStep } from "@/lib/types";
import { translations } from "@/lib/translations";
import { getPlayerToken } from "@/lib/client-id";
import { playConfettiPop, playVictoryChime } from "@/lib/race-audio";
import { useUiLang } from "@/lib/use-ui-lang";
import { Trophy } from "@phosphor-icons/react";
import ConfettiShower from "./ConfettiShower";
import PlayerAvatar from "./PlayerAvatar";

import RouteReplay from "./RouteReplay";

type PlayerCosmeticsMap = Record<
  string,
  {
    equipped_avatar: string;
    equipped_frame: string;
    equipped_name_color: string;
    equipped_confetti: string;
    equipped_sfx: string;
  }
>;

interface ResultsProps {
  room: Room;
  currentClientId: string;
  /** Rute final setiap pemain (key = clientId). */
  allRoutes: Record<string, RouteStep[]>;
  /** clientId pemenang. `null` jika semua menyerah. */
  winnerId: string | null;
  /** Dipanggil setelah `/api/room/play-again` sukses. */
  onPlayAgain: () => void;
}

export default function Results({
  room,
  currentClientId,
  allRoutes,
  winnerId,
  onPlayAgain,
}: ResultsProps) {
  const language = useUiLang();
  const router = useRouter();
  const isHost = currentClientId === room.hostClientId;

  const ranked = useMemo(
    () => buildLeaderboard(room, allRoutes),
    [room, allRoutes],
  );

  const parsedWinnerId = room.gameMode === "relay" && winnerId
    ? room.players.find(p => p.clientId === winnerId)?.team || winnerId
    : winnerId;

  const winner = parsedWinnerId
    ? ranked.find((r) => r.player.clientId === parsedWinnerId)
    : null;

  // Top 3 untuk podium (kalau jumlahnya cukup).
  const podium = ranked.slice(0, 3);

  const [cosmeticsMap, setCosmeticsMap] = useState<PlayerCosmeticsMap>({});
  const [cosmeticsLoaded, setCosmeticsLoaded] = useState(false);
  useEffect(() => {
    const usernames = Array.from(
      new Set(room.players.filter((p) => !p.isBot).map((p) => p.username)),
    );
    if (usernames.length === 0) {
      setCosmeticsLoaded(true);
      return;
    }
    fetch(`/api/room/cosmetics?usernames=${encodeURIComponent(usernames.join(","))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.cosmetics) setCosmeticsMap(data.cosmetics);
      })
      .catch(() => {})
      .finally(() => setCosmeticsLoaded(true));
  }, [room.players]);

  const victoryFxPlayedRef = useRef(false);
  useEffect(() => {
    if (!winner || !cosmeticsLoaded || victoryFxPlayedRef.current) return;
    victoryFxPlayedRef.current = true;
    playConfettiPop();
    const sfx = cosmeticsMap[winner.player.username]?.equipped_sfx;
    if (sfx) {
      playVictoryChime(sfx);
    }
  }, [winner, cosmeticsLoaded, cosmeticsMap]);

  const winnerConfettiId = winner
    ? cosmeticsMap[winner.player.username]?.equipped_confetti
    : undefined;

  // ------- Action: main lagi (host) -------
  const playAgainBusy = useRef(false);
  const [playAgainError, setPlayAgainError] = useState<string | null>(null);
  const [playAgainLoading, setPlayAgainLoading] = useState(false);

  const handlePlayAgain = useCallback(async () => {
    if (playAgainBusy.current) return;
    playAgainBusy.current = true;
    setPlayAgainError(null);
    setPlayAgainLoading(true);

    try {
      const res = await fetch("/api/room/play-again", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
        }),
      });
      if (!res.ok) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        setPlayAgainError(data.error ?? "Gagal mereset room.");
        return;
      }
      onPlayAgain();
    } catch {
      setPlayAgainError("Tidak bisa terhubung ke server.");
    } finally {
      setPlayAgainLoading(false);
      playAgainBusy.current = false;
    }
  }, [room.id, currentClientId, onPlayAgain]);

  // ------- Action: matchmaking lagi -------
  const [matchmakingLoading, setMatchmakingLoading] = useState(false);
  const [matchmakingError, setMatchmakingError] = useState<string | null>(null);

  const handleMatchmakingAgain = useCallback(async () => {
    if (matchmakingLoading) return;
    setMatchmakingLoading(true);
    setMatchmakingError(null);

    try {
      await fetch("/api/room/leave", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
        }),
      }).catch((e) => console.warn("Gagal keluar room:", e));

      const res = await fetch("/api/room/matchmaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: currentClientId,
          language: room.language ?? "id",
        }),
      });

      const data: { roomId?: string; error?: string } = await res.json();
      if (!res.ok || !data.roomId) {
        setMatchmakingError(data.error ?? "Gagal mencari lawan baru.");
        setMatchmakingLoading(false);
        return;
      }

      router.push(`/room/${data.roomId}`);
    } catch {
      setMatchmakingError("Terjadi kesalahan koneksi internet.");
      setMatchmakingLoading(false);
    }
  }, [room.id, room.language, currentClientId, router, matchmakingLoading]);

  // ------- Action: keluar -------
  const leaveBusy = useRef(false);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [showReplay, setShowReplay] = useState(false);

  const handleLeave = useCallback(async () => {
    if (leaveBusy.current) return;
    leaveBusy.current = true;
    setLeaveLoading(true);
    try {
      await fetch("/api/room/leave", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
        }),
      });
    } catch {
      // ignore
    } finally {
      router.push("/");
    }
  }, [room.id, currentClientId, router]);

  const t = translations[language];

  return (
    <main className="dot-bg flex flex-1 flex-col items-center bg-warm-cream px-4 py-8 sm:px-6 sm:py-10">
      <ConfettiShower
        active={!!winner}
        colors={getConfettiColors(winnerConfettiId)}
      />
      <div className="flex w-full max-w-[820px] flex-col gap-6">
        {/* ====== Header ====== */}
        <header className="relative overflow-hidden flex flex-col gap-3 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white text-charcoal-text px-6 py-6">
          <span className="font-bold text-medium-gray text-xs">
            {t.resultsRoom}{room.id}{room.isMatchmaking ? " • Ranked Matchmaking (ELO)" : ""}
          </span>

          {winner ? (
            <>
              <h1 className="flex flex-wrap items-baseline gap-2 font-black text-2xl sm:text-4xl text-charcoal-text">
                <span>{winner.player.username}</span>
                <span className="rounded-full bg-lime-accent border border-charcoal-text px-3 py-0.5 text-sm font-black text-charcoal-text">
                  {t.wins}
                </span>
              </h1>
              <p className="text-medium-gray text-sm font-medium">
                {t.finishedIn
                  .replace("{time}", formatTime(winner.finishTimeSec ?? 0))
                  .replace("{clicks}", String(winner.steps))}
              </p>
            </>
          ) : (
            <>
              <h1 className="font-black text-2xl sm:text-4xl text-burnt-orange">
                {t.allSurrendered}
              </h1>
              <p className="text-medium-gray text-sm font-medium">
                {t.noWinner}
              </p>
            </>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-warm-gray bg-light-beige px-3 py-1 font-bold text-charcoal-text">
              {room.startArticle.replace(/_/g, " ")}
            </span>
            <span aria-hidden="true" className="text-medium-gray font-black">➔</span>
            <span className="rounded-full border border-charcoal-text bg-lime-accent px-3 py-1 font-extrabold text-charcoal-text">
              {room.endArticle.replace(/_/g, " ")}
            </span>
          </div>
        </header>

        {/* ====== Podium top-3 ====== */}
        {podium.length >= 2 && winner && (
          <Podium podium={podium} currentClientId={currentClientId} language={language} room={room} cosmeticsMap={cosmeticsMap} />
        )}

        {/* ====== Leaderboard penuh ====== */}
        <section className="flex flex-col gap-4 bg-pure-white p-6 rounded-2xl border-2 border-charcoal-text border-b-4">
          <div className="flex items-center justify-between border-b border-warm-gray pb-3">
            <h2 className="font-black text-charcoal-text text-lg flex items-center gap-2">
              <Trophy size={18} weight="bold" />
              <span>{t.standings}</span>
            </h2>
            <span className="rounded-full bg-light-beige px-2.5 py-0.5 text-xs font-extrabold text-charcoal-text">
              {language === "en" ? "Standings" : "Klasemen"}
            </span>
          </div>

          <ol className="flex flex-col gap-3">
            {ranked.map((row, index) => (
              <LeaderboardRow
                key={row.player.clientId}
                position={index + 1}
                row={row}
                isMe={row.player.clientId === currentClientId}
                isWinner={parsedWinnerId === row.player.clientId}
                winnerId={parsedWinnerId}
                language={language}
                cosmeticsMap={cosmeticsMap}
              />
            ))}
          </ol>
        </section>

        {/* ====== Rute ====== */}
        <section className="flex flex-col gap-4 bg-pure-white p-6 rounded-2xl border-2 border-charcoal-text border-b-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-gray pb-3">
            <h2 className="font-black text-charcoal-text text-lg">
              {t.playerRoutes}
            </h2>
            <button
              type="button"
              onClick={() => setShowReplay(true)}
              className="rounded-full border-2 border-charcoal-text border-b-3 bg-lime-accent px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
            >
              {t.compareRoutes}
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {ranked.map((row) => (
              <RouteAccordion
                key={row.player.clientId}
                row={row}
                openByDefault={parsedWinnerId === row.player.clientId}
                isMe={row.player.clientId === currentClientId}
                winnerId={parsedWinnerId}
                language={language}
              />
            ))}
          </div>
        </section>

        {/* ====== Actions ====== */}
        <section className="flex flex-col gap-3">
          {(playAgainError || matchmakingError) && (
            <div
              role="alert"
              className="rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-4 py-3 text-xs font-bold text-burnt-orange"
            >
              {playAgainError || matchmakingError}
            </div>
          )}

          {room.isMatchmaking ? (
            <>
              <button
                type="button"
                onClick={handleMatchmakingAgain}
                disabled={matchmakingLoading || leaveLoading}
                className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3.5 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:opacity-60"
              >
                {matchmakingLoading ? t.findingNewOpponent : t.findOpponentAgain}
              </button>

              <button
                type="button"
                onClick={handleLeave}
                disabled={leaveLoading || matchmakingLoading}
                className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-3.5 text-sm font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer disabled:opacity-60"
              >
                {leaveLoading ? t.leaving : t.leaveToHomepage}
              </button>
            </>
          ) : (
            <>
              {isHost ? (
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  disabled={playAgainLoading || leaveLoading}
                  className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3.5 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                >
                  {playAgainLoading ? t.resettingRoom : t.playAgain}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-charcoal-text bg-pure-white px-5 py-3.5 text-sm font-bold text-charcoal-text">
                  <span
                    className="bg-burnt-orange pd-pulse inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                    aria-hidden="true"
                  />
                  <span>{t.waitingHostNext}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleLeave}
                disabled={leaveLoading || playAgainLoading}
                className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-3.5 text-sm font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer disabled:opacity-60"
              >
                {leaveLoading ? t.leaving : t.leaveRoom}
              </button>
            </>
          )}

          <a
            href="https://saweria.co/WikiRace"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex w-full items-center justify-center rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white py-3 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-accent active:translate-y-0.5"
          >
            {t.supportServer}
          </a>
        </section>
      </div>
      {showReplay && (
        <RouteReplay
          rows={ranked}
          winnerId={parsedWinnerId}
          onClose={() => setShowReplay(false)}
          language={language}
        />
      )}
    </main>
  );
}

// ============================================================
// ELO Rating Segmented Bar
// ============================================================

function EloRatingBar({ elo }: { elo: number }) {
  // Map ELO range 800 to 1800 into 10 segments
  const minElo = 800;
  const maxElo = 1800;
  const segmentsCount = 10;
  const activeSegments = Math.max(
    1,
    Math.min(
      segmentsCount,
      Math.round(((elo - minElo) / (maxElo - minElo)) * segmentsCount)
    )
  );

  return (
    <div className="flex gap-0.5 items-center mt-1" title={`${elo} ELO`}>
      {Array.from({ length: segmentsCount }).map((_, idx) => {
        const isActive = idx < activeSegments;
        let colorClass = "bg-charcoal-text/10 dark:bg-warm-cream/10";
        if (isActive) {
          if (idx < 4) {
            colorClass = "bg-lime-soft"; // low ELO
          } else if (idx < 8) {
            colorClass = "bg-lime-accent"; // medium ELO
          } else {
            colorClass = "bg-burnt-orange animate-pulse"; // high ELO
          }
        }
        return (
          <div
            key={idx}
            className={`w-2.5 h-1.5 rounded-sm ${colorClass}`}
          />
        );
      })}
    </div>
  );
}

// ============================================================
// Podium
// ============================================================

function Podium({
  podium,
  currentClientId,
  language,
  room,
  cosmeticsMap,
}: {
  podium: RankedPlayer[];
  currentClientId: string;
  language: "id" | "en";
  room: Room;
  cosmeticsMap: PlayerCosmeticsMap;
}) {
  // Tampilkan urutan: 2 - 1 - 3 supaya juara di tengah.
  const arranged = [podium[1] ?? null, podium[0] ?? null, podium[2] ?? null];

  return (
    <section className="flex items-end justify-center gap-3 bg-pure-white text-charcoal-text px-4 py-6 sm:gap-4 sm:px-6 rounded-2xl border-2 border-charcoal-text border-b-4">
      {arranged.map((row, idx) => {
        if (!row) return <div key={idx} className="flex-1" />;

        const place = idx === 1 ? 1 : idx === 0 ? 2 : 3;
        const heights = { 1: "130px", 2: "105px", 3: "85px" } as const;
        const medals = { 1: "#1", 2: "#2", 3: "#3" } as const;
        const neonBorders = {
          1: "border-2 border-charcoal-text bg-lime-accent/35",
          2: "border-2 border-warm-gray bg-light-beige/70",
          3: "border-2 border-burnt-orange/40 bg-burnt-orange/10",
        } as const;
        const placeColors = {
          1: "text-charcoal-text",
          2: "text-medium-gray",
          3: "text-burnt-orange",
        } as const;

        const isMe = room.gameMode === "relay"
          ? room.players.find(p => p.clientId === currentClientId)?.team === row.player.clientId
          : row.player.clientId === currentClientId;
        const cosmetic = cosmeticsMap[row.player.username];
        const nameColor = getNameColorClass(cosmetic?.equipped_name_color);

        return (
          <div
            key={row.player.clientId}
            className="flex flex-1 flex-col items-center gap-2"
          >
            {room.gameMode === "relay" ? (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-charcoal-text bg-charcoal-text text-xs font-black text-lime-accent sm:h-12 sm:w-12"
                aria-hidden="true"
              >
                TM
              </div>
            ) : (
              <PlayerAvatar
                username={row.player.username}
                avatarId={cosmetic?.equipped_avatar}
                frameId={cosmetic?.equipped_frame}
                size="md"
              />
            )}
            <div
              className="text-center font-extrabold text-charcoal-text"
              style={{ fontSize: "12px", lineHeight: 1.1 }}
            >
              <span className={`block truncate max-w-[80px] sm:max-w-[160px] ${nameColor}`}>
                {row.player.username}
              </span>
              {isMe && (
                <span className="text-medium-gray block text-[11px] font-bold">
                  {language === "en" ? "(you)" : "(kamu)"}
                </span>
              )}
              {row.player.elo !== undefined && (
                <div className="font-mono flex flex-col items-center justify-center mt-0.5 text-[11px]">
                  <div className="flex items-center gap-1 font-bold text-medium-gray">
                    <span>{row.player.elo} ELO</span>
                    {row.player.eloChange !== undefined && row.player.eloChange !== 0 && (
                      <span
                        className="font-extrabold"
                        style={{
                          color: row.player.eloChange > 0 ? "#1F7A3E" : "#D95300",
                        }}
                      >
                        {row.player.eloChange > 0 ? `+${row.player.eloChange}` : row.player.eloChange}
                      </span>
                    )}
                  </div>
                  <EloRatingBar elo={row.player.elo} />
                </div>
              )}
            </div>
            <div
              className={`flex w-full flex-col items-center justify-end gap-1 px-2 py-3 rounded-xl relative ${neonBorders[place]}`}
              style={{
                minHeight: heights[place],
              }}
            >
              <span className="font-mono text-xs font-black text-medium-gray" aria-hidden="true">
                {medals[place]}
              </span>
              <span
                className={`font-black tabular-nums ${placeColors[place]}`}
                style={{ fontSize: 20 }}
              >
                P{place}
              </span>
              {row.finishTimeSec !== undefined ? (
                <span className="font-mono text-xs font-bold tabular-nums text-charcoal-text">
                  {formatTime(row.finishTimeSec)}
                </span>
              ) : (
                <span className="font-mono text-xs font-bold text-medium-gray">
                  {row.steps} {language === "en" ? "clks" : "klik"}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

// ============================================================
// Leaderboard row
// ============================================================

interface LeaderboardRowProps {
  position: number;
  row: RankedPlayer;
  isMe: boolean;
  gameMode?: "solo" | "relay";
  isWinner: boolean;
  winnerId: string | null;
  language: "id" | "en";
  cosmeticsMap: PlayerCosmeticsMap;
}

function LeaderboardRow({
  position,
  row,
  isMe,
  gameMode,
  isWinner,
  winnerId,
  language,
  cosmeticsMap,
}: LeaderboardRowProps) {
  const { player, steps, finishTimeSec } = row;
  const cosmetic = cosmeticsMap[player.username];
  const nameColor = getNameColorClass(cosmetic?.equipped_name_color);
  const achievementBadges = computeResultBadges({
    player,
    route: row.route,
    winnerId,
  });

  let badgeLabel = "—";
  let badgeBg = "var(--color-paper-white)";
  if (player.status === "finished") {
    badgeLabel = "Finish";
    badgeBg = "var(--color-seafoam-teal)";
  } else if (player.status === "surrendered") {
    badgeLabel = language === "en" ? "Surrendered" : "Menyerah";
    badgeBg = "var(--color-stone-gray)";
  } else if (player.status === "playing") {
    badgeLabel = language === "en" ? "Not finished" : "Tidak finish";
    badgeBg = "var(--color-parchment)";
  }

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border-2 p-3 ${
        isWinner
          ? "border-charcoal-text bg-lime-accent/35"
          : isMe
            ? "border-charcoal-text bg-light-beige/70"
            : "border-warm-gray bg-pure-white"
      }`}
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-warm-gray bg-warm-cream font-mono text-sm font-black tabular-nums text-charcoal-text"
        aria-label={`Peringkat ${position}`}
      >
        {position}
      </span>

      <PlayerAvatar
        username={player.username}
        avatarId={cosmetic?.equipped_avatar}
        frameId={cosmetic?.equipped_frame}
        size="sm"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 font-extrabold text-charcoal-text text-sm">
          <span className={`truncate ${nameColor}`}>{player.username}</span>
          {isMe && (
            <span className="bg-charcoal-text text-warm-cream font-black text-[10px] px-2 py-0.5 rounded-full">
              {language === "en" ? "YOU" : "KAMU"}
            </span>
          )}
          {player.isHost && (
            <span className="text-medium-gray font-bold text-[10px] bg-light-beige px-2 py-0.5 rounded-full">
              HOST
            </span>
          )}
        </div>
        {row.teamMembers && (
          <div className="text-xs text-medium-gray mt-0.5 font-semibold truncate">
            {language === "en" ? "Players: " : "Pemain: "}
            {row.teamMembers.map(m => m.username).join(", ")}
          </div>
        )}
        <div className="text-medium-gray flex flex-wrap items-center gap-x-2 font-mono text-xs mt-0.5">
          <span className="tabular-nums font-bold text-charcoal-text">{steps} {language === "en" ? "clicks" : "klik"}</span>
          {finishTimeSec !== undefined && (
            <>
              <span className="opacity-50">·</span>
              <span className="tabular-nums font-bold text-charcoal-text">{formatTime(finishTimeSec)}</span>
            </>
          )}
          {player.elo !== undefined && (
            <>
              <span className="opacity-50">·</span>
              <span className="font-extrabold text-charcoal-text">
                {player.elo} ELO
              </span>
              {player.eloChange !== undefined && player.eloChange !== 0 && (
                <span
                  className={`font-black text-xs px-1.5 py-0.5 rounded-full ${
                    player.eloChange > 0 
                      ? "bg-lime-accent text-charcoal-text" 
                      : "bg-burnt-orange/15 text-burnt-orange"
                  }`}
                >
                  {player.eloChange > 0 ? `+${player.eloChange}` : `${player.eloChange}`}
                </span>
              )}
            </>
          )}
        </div>
        {achievementBadges.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {achievementBadges.map((badge) => (
              <AchievementBadgePill key={badge.id} badge={badge} />
            ))}
          </div>
        )}
      </div>

      <span
        className="rounded-full border border-charcoal-text/20 px-3 py-1 text-xs font-extrabold text-charcoal-text"
        style={{ background: badgeBg }}
      >
        {badgeLabel}
      </span>
    </li>
  );
}

// ============================================================
// Route accordion
// ============================================================

interface RouteAccordionProps {
  row: RankedPlayer;
  openByDefault: boolean;
  isMe: boolean;
  gameMode?: "solo" | "relay";
  winnerId: string | null;
  language: "id" | "en";
}

function RouteAccordion({
  row,
  openByDefault,
  isMe,
  gameMode,
  winnerId,
  language,
}: RouteAccordionProps) {
  const { player, route, steps, finishTimeSec } = row;
  const finished = player.status === "finished";
  const surrendered = player.status === "surrendered";
  const color = avatarColor(player.username);
  const achievementBadges = computeResultBadges({
    player,
    route,
    winnerId,
  });

  return (
    <details
      className="rounded-xl border-2 border-charcoal-text bg-pure-white text-charcoal-text overflow-hidden"
      open={openByDefault}
    >
      <summary
        className="flex cursor-pointer items-center gap-3 px-4 py-3 select-none hover:bg-warm-cream/40"
        style={{ listStyle: "none" }}
      >
        <span
          className="flex shrink-0 items-center justify-center font-extrabold uppercase text-pure-white rounded-full border border-charcoal-text"
          style={{
            width: 32,
            height: 32,
            background: color,
            fontSize: 12,
          }}
          aria-hidden="true"
        >
          {initials(player.username)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-black text-charcoal-text text-sm">
            <span className="truncate">{player.username}</span>
            {finished && (
              <span className="rounded-full bg-lime-accent border border-charcoal-text px-2 py-0.5 text-[11px] font-black text-charcoal-text">
                {language === "en" ? "Finisher" : "Selesai"}
              </span>
            )}
            {isMe && (
              <span className="bg-light-beige text-charcoal-text font-extrabold text-[11px] px-2 py-0.5 rounded-full">
                {language === "en" ? "YOU" : "KAMU"}
              </span>
            )}
          </div>
          <div className="text-medium-gray flex flex-wrap items-center gap-x-2 font-mono text-xs mt-0.5">
            <span className="tabular-nums">{steps} {language === "en" ? "clicks" : "klik"}</span>
            {finishTimeSec !== undefined && (
              <>
                <span className="opacity-50">·</span>
                <span className="tabular-nums">
                  {formatTime(finishTimeSec)}
                </span>
              </>
            )}
            {surrendered && (
              <>
                <span className="opacity-50">·</span>
                <span className="text-burnt-orange font-bold text-xs">{language === "en" ? "surrendered" : "menyerah"}</span>
              </>
            )}
            {player.elo !== undefined && (
              <>
                <span className="opacity-50">·</span>
                <span className="font-bold text-charcoal-text">
                  {player.elo} ELO
                </span>
                {player.eloChange !== undefined && player.eloChange !== 0 && (
                  <span
                    className={`font-extrabold ${
                      player.eloChange > 0 ? "text-charcoal-text" : "text-burnt-orange"
                    }`}
                  >
                    ({player.eloChange > 0 ? `+${player.eloChange}` : player.eloChange})
                  </span>
                )}
              </>
            )}
          </div>
          {achievementBadges.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {achievementBadges.map((badge) => (
                <AchievementBadgePill key={badge.id} badge={badge} />
              ))}
            </div>
          )}
        </div>
        <span
          className="text-medium-gray transition-transform"
          style={{ fontSize: "16px" }}
          aria-hidden="true"
        >
          ▾
        </span>
      </summary>

      <div className="border-t border-warm-gray bg-warm-cream/40 px-4 py-3">
        {route.length === 0 ? (
          <p className="text-medium-gray text-xs">
            {language === "en" ? "Player did not open any articles." : "Pemain tidak sempat membuka artikel apa pun."}
          </p>
        ) : (
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-xs">
            {route.map((step, i) => {
              const isLast = i === route.length - 1;
              const isStart = i === 0;
              const isFinishStep = finished && isLast;
              const showStopHere = isLast && !finished;

              let bg = "bg-pure-white text-charcoal-text border border-warm-gray";
              if (isStart) bg = "bg-light-beige border border-charcoal-text text-charcoal-text font-bold";
              if (isFinishStep) bg = "bg-lime-accent text-charcoal-text border border-charcoal-text font-black";

              return (
                <li
                  key={`${step.article}-${i}`}
                  className="flex items-center gap-1"
                >
                  <span
                    className={`inline-flex items-baseline gap-1.5 ${bg}`}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "var(--radius-button)",
                      fontSize: "12px",
                    }}
                  >
                    <span className="font-bold">{step.article}</span>
                    <span className="opacity-65 text-[10px] tabular-nums">
                      ({formatTime(step.timestamp)})
                    </span>
                  </span>
                  {showStopHere && (
                    <span
                      className="text-burnt-orange font-bold text-[10px] uppercase ml-1"
                    >
                      {language === "en" ? "(stopped)" : "(berhenti)"}
                    </span>
                  )}
                  {!isLast && (
                    <span
                      className="text-lime-accent px-1 font-black text-sm"
                      aria-hidden="true"
                    >
                      ➔
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </details>
  );
}

// ============================================================
// Helpers
// ============================================================

function AchievementBadgePill({ badge }: { badge: AchievementBadge }) {
  const className =
    badge.tone === "lime"
      ? "border-charcoal-text bg-lime-accent text-charcoal-text"
      : "border-warm-gray bg-warm-cream text-charcoal-text";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${className}`}
    >
      <span>{badge.label}</span>
    </span>
  );
}

export interface RankedPlayer {
  player: Player;
  teamMembers?: Player[];
  route: RouteStep[];
  steps: number;
  finishTimeSec?: number;
}

function buildLeaderboard(
  room: Room,
  allRoutes: Record<string, RouteStep[]>,
): RankedPlayer[] {
  let playersToRank = room.players;
  let groupedRoutes = allRoutes;
  const teamMembersMap = new Map<string, Player[]>();

  if (room.gameMode === "relay") {
    const teams = new Map<string, Player[]>();
    for (const p of room.players) {
      if (!p.team) continue;
      const teamList = teams.get(p.team) || [];
      teamList.push(p);
      teams.set(p.team, teamList);
    }
    
    playersToRank = [];
    groupedRoutes = {};

    for (const [teamName, teamPlayers] of Array.from(teams.entries())) {
      teamPlayers.sort((a, b) => (a.relayOrder ?? 0) - (b.relayOrder ?? 0));
      const lastPlayer = teamPlayers[teamPlayers.length - 1];
      const anyFinished = teamPlayers.some(p => p.status === "finished");
      
      let teamStatus = "waiting" as Player["status"];
      if (anyFinished) teamStatus = "finished";
      else if (teamPlayers.some(p => p.status === "playing")) teamStatus = "playing";
      else if (teamPlayers.some(p => p.status === "finished_leg")) teamStatus = "playing";
      else if (teamPlayers.some(p => p.status === "surrendered")) teamStatus = "surrendered";

      const compositeRoute: RouteStep[] = [];
      for (const p of teamPlayers) {
        const pRoute = allRoutes[p.clientId] ?? p.route ?? [];
        if (pRoute.length > 0) {
          if (compositeRoute.length > 0 && compositeRoute[compositeRoute.length - 1].article === pRoute[0].article) {
             compositeRoute.push(...pRoute.slice(1));
          } else {
             compositeRoute.push(...pRoute);
          }
        }
      }

      playersToRank.push({
        ...lastPlayer,
        clientId: teamName,
        username: `Tim ${teamName}`,
        status: teamStatus,
        route: compositeRoute,
        isBot: false,
      });
      groupedRoutes[teamName] = compositeRoute;
      teamMembersMap.set(teamName, teamPlayers);
    }
  }

  const rows: RankedPlayer[] = playersToRank.map((p) => {
    const route = groupedRoutes[p.clientId] ?? p.route ?? [];
    const steps = Math.max(0, route.length - 1);
    let finishTimeSec: number | undefined;
    if (p.status === "finished" && route.length > 0) {
      finishTimeSec = route[route.length - 1].timestamp;
    }
    return { 
      player: p, 
      route, 
      steps, 
      finishTimeSec,
      ...(teamMembersMap.has(p.clientId) ? { teamMembers: teamMembersMap.get(p.clientId) } : {})
    };
  });

  const groupRank: Record<Player["status"], number> = {
    finished: 0,
    finished_leg: 1,
    waiting: 1,
    playing: 1,
    surrendered: 2,
  };

  rows.sort((a, b) => {
    const ga = groupRank[a.player.status];
    const gb = groupRank[b.player.status];
    if (ga !== gb) return ga - gb;

    if (a.player.status === "finished" && b.player.status === "finished") {
      const af = a.player.finishedAt ?? Number.MAX_SAFE_INTEGER;
      const bf = b.player.finishedAt ?? Number.MAX_SAFE_INTEGER;
      return af - bf;
    }
    return b.steps - a.steps;
  });

  return rows;
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
