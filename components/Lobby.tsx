"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { getPacksByLanguage } from "@/lib/challenges";
import { avatarColor, initials } from "@/lib/avatar";
import type { Room, WikiLanguage } from "@/lib/types";
import { LANGUAGE_OPTIONS, searchArticles } from "@/lib/wikipedia";
import AudioToggleWidget from "./AudioToggleWidget";
import { translations } from "@/lib/translations";
import { getPlayerToken } from "@/lib/client-id";
import { useUiLang } from "@/lib/use-ui-lang";
import {
  ArrowRight,
  Sword,
  Target,
  Book,
  Gear,
  Trophy,
  Shuffle,
  Coffee,
  PersonSimpleRun,
  Crown,
  Prohibit,
  Warning,
  CaretDown,
} from "@phosphor-icons/react";

import { BOT_LOBBY_CHAT_ID, BOT_LOBBY_CHAT_EN, BOT_EMOJIS } from "@/lib/bot-names";

interface LobbyProps {
  room: Room;
  currentClientId: string;
  clockOffset?: number;
  ablyChannel?: any;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const SAVE_DEBOUNCE_MS = 600;

export default function Lobby({ room, currentClientId, clockOffset = 0, ablyChannel }: LobbyProps) {
  const uiLanguage = useUiLang();
  const t = translations[uiLanguage];
  const router = useRouter();
  const isHost = room.hostClientId === currentClientId;

  const [startArticle, setStartArticle] = useState(room.startArticle);
  const [endArticle, setEndArticle] = useState(room.endArticle);
  const [checkpoints, setCheckpoints] = useState<string[]>(room.checkpoints || []);
  const [language, setLanguage] = useState<WikiLanguage>(room.language ?? "id");
  const [gameMode, setGameMode] = useState<"competitive" | "casual" | "relay">(room.gameMode ?? "competitive");
  const [copied, setCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "shared" | "copied">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [surprising, setSurprising] = useState(false);

  // Aturan Kustom
  const [clickLimit, setClickLimit] = useState<number>(room.customRules?.clickLimit ?? 0);
  const [timeLimit, setTimeLimit] = useState<number>(room.customRules?.timeLimit ?? 0);
  const [bannedArticles, setBannedArticles] = useState<string[]>(room.customRules?.bannedArticles ?? []);
  const [banInput, setBanInput] = useState("");
  const [banSuggestions, setBanSuggestions] = useState<string[]>([]);
  const [banOpen, setBanOpen] = useState(false);
  const [banSearching, setBanSearching] = useState(false);
  const banDebounceRef = useRef<number | null>(null);
  const banReqIdRef = useRef(0);

  // Hitung mundur untuk matchmaking & ready up
  const [toggleReadyLoading, setToggleReadyLoading] = useState(false);
  const [readyCountdown, setReadyCountdown] = useState<number | null>(null);

  useEffect(() => {
    const q = banInput.trim();
    if (banDebounceRef.current) window.clearTimeout(banDebounceRef.current);

    if (q.length < 2) {
      banDebounceRef.current = window.setTimeout(() => {
        setBanSuggestions([]);
        setBanSearching(false);
      }, 0);
      return;
    }

    const myReqId = ++banReqIdRef.current;
    banDebounceRef.current = window.setTimeout(async () => {
      setBanSearching(true);
      const result = await searchArticles(q, language).catch(
        () => [] as string[],
      );
      if (myReqId !== banReqIdRef.current) return;
      setBanSuggestions(result);
      setBanSearching(false);
    }, 250);

    return () => {
      if (banDebounceRef.current) window.clearTimeout(banDebounceRef.current);
    };
  }, [banInput, language]);

  // Redirect and alert if kicked (AFK)
  useEffect(() => {
    const isMeInRoom = room.players.some((p) => p.clientId === currentClientId);
    if (!isMeInRoom && room.status === "lobby") {
      try {
        window.sessionStorage.setItem("wikirace:toast", uiLanguage === "en"
          ? "You were kicked from the Ranked lobby for not readying up (AFK)!"
          : "Kamu dikeluarkan dari lobi Ranked karena tidak bersiap (AFK)!"
        );
      } catch {}
      router.replace("/");
    }
  }, [room.players, currentClientId, room.status, router, uiLanguage]);

  // Efek untuk memicu bot join jika pemain sendirian di Ranked matchmaking > 20 detik
  useEffect(() => {
    if (!room.isMatchmaking || room.status !== "lobby" || room.players.length !== 1) {
      return;
    }

    let botJoinCalled = false;

    const checkTimeout = () => {
      const elapsed = (Date.now() + clockOffset) - room.createdAt;
      if (elapsed >= 20000 && !botJoinCalled) {
        botJoinCalled = true;

        // Jumlah bot acak (1-3) dengan distribusi berbobot:
        // 40% = 1 bot, 35% = 2 bot, 25% = 3 bot
        const roll = Math.random();
        const botCount = roll < 0.40 ? 1 : roll < 0.75 ? 2 : 3;

        // Panggil API bot-join untuk mengundang bot masuk ke Ranked match
        void fetch("/api/room/bot-join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId: room.id, clientId: currentClientId, botCount }),
        }).catch((err) => {
          console.warn("Gagal mengundang bot matchmaking:", err);
        });
      }
    };

    checkTimeout();
    const interval = setInterval(checkTimeout, 1000);
    return () => clearInterval(interval);
  }, [room.isMatchmaking, room.status, room.players.length, room.createdAt, room.id, clockOffset, currentClientId]);

  // Efek untuk auto-ready bot setelah delay acak (1 s/d 2.5s) - Host Only
  useEffect(() => {
    if (!room.isMatchmaking || room.status !== "lobby" || !isHost) return;

    const unreadyBots = room.players.filter((p) => p.isBot && !p.ready);
    if (unreadyBots.length === 0) return;

    const timers = unreadyBots.map((bot) => {
      const delay = 1000 + Math.random() * 1500;
      return setTimeout(async () => {
        try {
          await fetch("/api/room/ready", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              roomId: room.id,
              clientId: currentClientId,
              targetClientId: bot.clientId,
              ready: true,
            }),
          });
        } catch (err) {
          console.warn("Gagal mengubah status ready bot:", err);
        }
      }, delay);
    });

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [room.players, room.isMatchmaking, room.status, isHost, room.id, currentClientId]);

  // Efek chat & emoji random untuk bot di lobi agar terasa "hidup"
  useEffect(() => {
    if (!room.isMatchmaking || room.status !== "lobby" || !ablyChannel) return;

    const bots = room.players.filter((p) => p.isBot);
    if (bots.length === 0) return;

    // Setiap 4-8 detik, coba picu aksi acak dari salah satu bot
    const interval = setInterval(() => {
      const activeBot = bots[Math.floor(Math.random() * bots.length)];
      const actionRoll = Math.random();

      if (actionRoll < 0.35) {
        // Aksi A: Chat di lobi
        const isEn = room.language === "en";
        const pool = isEn ? BOT_LOBBY_CHAT_EN : BOT_LOBBY_CHAT_ID;
        const text = pool[Math.floor(Math.random() * pool.length)];

        void ablyChannel.publish("chat_message", {
          id: `bot-lobby-msg-${Math.random().toString(36).substring(2, 11)}`,
          clientId: activeBot.clientId,
          username: activeBot.username,
          text,
          timestamp: Date.now(),
        }).catch(() => {});
      } else if (actionRoll < 0.70) {
        // Aksi B: Kirim Emoji Reaction
        const emoji = BOT_EMOJIS[Math.floor(Math.random() * BOT_EMOJIS.length)];

        void ablyChannel.publish("emoji_reaction", {
          clientId: activeBot.clientId,
          username: activeBot.username,
          emojis: [emoji],
        }).catch(() => {});
      }
    }, 4000 + Math.random() * 4000);

    return () => clearInterval(interval);
  }, [room.players, room.isMatchmaking, room.status, room.language, ablyChannel]);

  // Efek hitung mundur 30 detik bersiap & kick unready
  useEffect(() => {
    if (!room.isMatchmaking || !room.matchFoundAt || room.players.length < 2 || room.status !== "lobby") {
      setReadyCountdown(null);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = (Date.now() + clockOffset) - room.matchFoundAt!;
      const secondsLeft = Math.max(0, Math.ceil((30000 - elapsed) / 1000));
      setReadyCountdown(secondsLeft);

      if (secondsLeft <= 0) {
        clearInterval(interval);
        
        const unreadyPlayers = room.players.filter(p => !p.ready);
        if (unreadyPlayers.length > 0) {
          // Hanya satu client yang menembak API kick untuk mencegah request storms
          const hostIsUnready = room.players.find(p => p.clientId === room.hostClientId)?.ready === false;
          const firstReadyHuman = room.players.find(p => p.ready && !p.isBot);
          const amFirstReadyHuman = firstReadyHuman?.clientId === currentClientId;
          
          if (isHost || (hostIsUnready && amFirstReadyHuman)) {
            const target = unreadyPlayers[0];
            void fetch("/api/room/kick-unready", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                roomId: room.id,
                clientId: currentClientId,
                targetClientId: target.clientId,
              }),
            }).catch(err => {
              console.warn("Gagal kick unready player:", err);
            });
          }
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [room.isMatchmaking, room.matchFoundAt, room.players, room.status, currentClientId, room.hostClientId, isHost, clockOffset, room.id]);

  // Re-sync kalau update datang dari server.
  const lastSyncedRef = useRef({
    start: room.startArticle,
    end: room.endArticle,
    language: room.language ?? "id",
    gameMode: room.gameMode ?? "competitive",
    checkpoints: room.checkpoints || [],
    clickLimit: room.customRules?.clickLimit ?? 0,
    timeLimit: room.customRules?.timeLimit ?? 0,
    bannedArticles: room.customRules?.bannedArticles ?? [],
  });
  useEffect(() => {
    const serverLang = room.language ?? "id";
    const serverMode = room.gameMode ?? "competitive";
    const serverClickLimit = room.customRules?.clickLimit ?? 0;
    const serverTimeLimit = room.customRules?.timeLimit ?? 0;
    const serverBannedArticles = room.customRules?.bannedArticles ?? [];

    const startChanged = room.startArticle !== lastSyncedRef.current.start;
    const endChanged = room.endArticle !== lastSyncedRef.current.end;
    const langChanged = serverLang !== lastSyncedRef.current.language;
    const modeChanged = serverMode !== lastSyncedRef.current.gameMode;
    const clickLimitChanged = serverClickLimit !== lastSyncedRef.current.clickLimit;
    const timeLimitChanged = serverTimeLimit !== lastSyncedRef.current.timeLimit;
    const bannedArticlesChanged = JSON.stringify(serverBannedArticles) !== JSON.stringify(lastSyncedRef.current.bannedArticles);
    const checkpointsChanged = JSON.stringify(room.checkpoints || []) !== JSON.stringify(lastSyncedRef.current.checkpoints || []);

    if (
      startChanged ||
      endChanged ||
      langChanged ||
      modeChanged ||
      clickLimitChanged ||
      timeLimitChanged ||
      bannedArticlesChanged ||
      checkpointsChanged
    ) {
      setStartArticle(room.startArticle);
      setEndArticle(room.endArticle);
      setLanguage(serverLang);
      setGameMode(serverMode);
      setClickLimit(serverClickLimit);
      setTimeLimit(serverTimeLimit);
      setBannedArticles(serverBannedArticles);
      setCheckpoints(room.checkpoints || []);
      lastSyncedRef.current = {
        start: room.startArticle,
        end: room.endArticle,
        language: serverLang,
        gameMode: serverMode,
        checkpoints: room.checkpoints || [],
        clickLimit: serverClickLimit,
        timeLimit: serverTimeLimit,
        bannedArticles: serverBannedArticles,
      };
    }
  }, [room.startArticle, room.endArticle, room.language, room.gameMode, room.customRules, room.checkpoints]);

  // ------- Save articles (host only) — debounced -------
  const saveTimer = useRef<number | null>(null);

  const saveArticles = useCallback(
    async (
      start: string,
      end: string,
      lang: WikiLanguage,
      mode: "competitive" | "casual" | "relay",
      rules?: { clickLimit: number; timeLimit: number; bannedArticles: string[] },
      cps?: string[]
    ) => {
      if (!isHost) return;
      const s = start.trim();
      const e = end.trim();
      const articlesValid = !!s && !!e && s !== e;
      const langChanged = lang !== lastSyncedRef.current.language;
      const modeChanged = mode !== lastSyncedRef.current.gameMode;
      
      const targetRules = rules ?? {
        clickLimit: lastSyncedRef.current.clickLimit,
        timeLimit: lastSyncedRef.current.timeLimit,
        bannedArticles: lastSyncedRef.current.bannedArticles,
      };

      const clickLimitChanged = targetRules.clickLimit !== lastSyncedRef.current.clickLimit;
      const timeLimitChanged = targetRules.timeLimit !== lastSyncedRef.current.timeLimit;
      const bannedArticlesChanged = JSON.stringify(targetRules.bannedArticles) !== JSON.stringify(lastSyncedRef.current.bannedArticles);
      const checkpointsChanged = JSON.stringify(cps || []) !== JSON.stringify(lastSyncedRef.current.checkpoints || []);

      const rulesChanged = clickLimitChanged || timeLimitChanged || bannedArticlesChanged;

      if (!articlesValid && !langChanged && !modeChanged && !rulesChanged && !checkpointsChanged) return;

      try {
        const res = await fetch("/api/room/set-articles", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Player-Token": getPlayerToken(room.id),
          },
          body: JSON.stringify({
            roomId: room.id,
            clientId: currentClientId,
            startArticle: s,
            endArticle: e,
            checkpoints: cps,
            language: lang,
            gameMode: mode,
            customRules: targetRules,
          }),
        });
        if (!res.ok) {
          const data: { error?: string } = await res.json().catch(() => ({}));
          if (articlesValid) {
            setError(data.error ?? "Gagal menyimpan artikel.");
          }
        } else {
          setError(null);
          lastSyncedRef.current = {
            start: s,
            end: e,
            language: lang,
            gameMode: mode,
            checkpoints: cps || [],
            clickLimit: targetRules.clickLimit,
            timeLimit: targetRules.timeLimit,
            bannedArticles: targetRules.bannedArticles,
          };
        }
      } catch {
        setError("Tidak bisa terhubung ke server.");
      }
    },
    [isHost, room.id, currentClientId],
  );
  const scheduleSave = useCallback((
    start: string,
    end: string,
    lang: WikiLanguage,
    mode: "competitive" | "casual" | "relay",
    rules?: { clickLimit: number; timeLimit: number; bannedArticles: string[] },
    cps?: string[]
  ) => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      void saveArticles(start, end, lang, mode, rules, cps);
    }, SAVE_DEBOUNCE_MS);
  }, [saveArticles]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, []);

  async function handleStart() {
    const canInitiate = room.isMatchmaking || isHost;
    if (!canInitiate || starting) return;
    setError(null);
    setStarting(true);

    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
      await saveArticles(startArticle, endArticle, language, gameMode, { clickLimit, timeLimit, bannedArticles }, checkpoints);
    }

    try {
      const res = await fetch("/api/room/start", {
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
        setError(data.error ?? "Gagal memulai game.");
      }
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setStarting(false);
    }
  }

  async function handleSurpriseMe() {
    if (!isHost || surprising || starting) return;
    setError(null);
    setSurprising(true);

    // Batal simpanan debounced agar tidak menimpa artikel acak
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }

    try {
      const res = await fetch("/api/room/set-articles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
          random: true,
          language,
        }),
      });
      if (!res.ok) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        setError(data.error ?? "Gagal generate artikel random.");
      }
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setSurprising(false);
    }
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(room.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  /**
   * Bagikan link join. Pakai Web Share API kalau ada (lebih natural di mobile),
   * fallback ke copy URL ke clipboard.
   */
  async function handleShareLink() {
    const shareUrl = `${window.location.origin}/?room=${room.id}`;
    const text = `Ayo main WikiRace bareng! Kode room: ${room.id}`;

    // Web Share API tersedia di sebagian besar mobile + browser modern.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "WikiRace Indonesia",
          text,
          url: shareUrl,
        });
        setShareStatus("shared");
        window.setTimeout(() => setShareStatus("idle"), 1500);
        return;
      } catch (err) {
        // User cancel share dialog → return tanpa fallback ke copy.
        const aborted =
          err instanceof DOMException && err.name === "AbortError";
        if (aborted) return;
      }
    }

    // Fallback: copy URL ke clipboard.
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus("copied");
      window.setTimeout(() => setShareStatus("idle"), 1800);
    } catch {
      // Last resort: copy kode saja
      try {
        await navigator.clipboard.writeText(room.id);
        setShareStatus("copied");
        window.setTimeout(() => setShareStatus("idle"), 1800);
      } catch {
        // ignore
      }
    }
  }

  async function handleLeave() {
    if (leaving) return;
    setLeaving(true);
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
  }

  async function handleSelectPack(packId: string) {
    if (!isHost || starting) return;
    setError(null);
    setStarting(true);

    // Batal simpanan debounced agar tidak menimpa paket artikel
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    try {
      const res = await fetch("/api/room/set-articles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
          packId,
          language,
        }),
      });
      if (!res.ok) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        setError(data.error ?? "Gagal memuat tantangan.");
      }
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setStarting(false);
    }
  }

  async function handleToggleReady() {
    if (toggleReadyLoading) return;
    const me = room.players.find((p) => p.clientId === currentClientId);
    if (!me) return;
    const nextReady = !me.ready;
    setToggleReadyLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/room/ready", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: currentClientId,
          ready: nextReady,
        }),
      });
      if (!res.ok) {
        const data: { error?: string } = await res.json().catch(() => ({}));
        setError(data.error ?? (uiLanguage === "en" ? "Failed to ready up." : "Gagal mengubah status bersiap."));
      }
    } catch {
      setError(uiLanguage === "en" ? "Cannot connect to server." : "Tidak bisa terhubung ke server.");
    } finally {
      setToggleReadyLoading(false);
    }
  }

  async function handleChangeTeam(targetClientId: string, team: "A" | "B") {
    if (!isHost && targetClientId !== currentClientId) return;
    try {
      const res = await fetch("/api/room/update-team", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Player-Token": getPlayerToken(room.id),
        },
        body: JSON.stringify({
          roomId: room.id,
          clientId: targetClientId,
          team,
        }),
      });
      if (!res.ok) {
        console.error("Gagal mengubah tim pemain.");
      }
    } catch (e) {
      console.error(e);
    }
  }

  const handleClickLimitChange = (val: number) => {
    setClickLimit(val);
    scheduleSave(startArticle, endArticle, language, gameMode, {
      clickLimit: val,
      timeLimit,
      bannedArticles,
    });
  };

  const handleTimeLimitChange = (val: number) => {
    setTimeLimit(val);
    scheduleSave(startArticle, endArticle, language, gameMode, {
      clickLimit,
      timeLimit: val,
      bannedArticles,
    });
  };

  const handleAddBannedArticle = (articleName: string) => {
    const clean = articleName.trim();
    if (!clean) return;
    if (bannedArticles.some(a => a.toLowerCase() === clean.toLowerCase())) return;
    const nextList = [...bannedArticles, clean];
    setBannedArticles(nextList);
    setBanInput("");
    void saveArticles(startArticle, endArticle, language, gameMode, {
      clickLimit,
      timeLimit,
      bannedArticles: nextList,
    });
  };

  const handleRemoveBannedArticle = (index: number) => {
    const nextList = bannedArticles.filter((_, i) => i !== index);
    setBannedArticles(nextList);
    void saveArticles(startArticle, endArticle, language, gameMode, {
      clickLimit,
      timeLimit,
      bannedArticles: nextList,
    });
  };

  const handleBanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddBannedArticle(banInput);
    }
  };

  const trimmedStart = startArticle.trim();
  const trimmedEnd = endArticle.trim();
  const articlesValid =
    !!trimmedStart && !!trimmedEnd && trimmedStart !== trimmedEnd;
  const enoughPlayers = room.players.length >= MIN_PLAYERS;
  const canStart = isHost && articlesValid && enoughPlayers;

  // Calculate matchmaking ready states
  const numPlayers = room.players.length;
  const readyCount = room.players.filter(p => p.ready).length;
  const allReady = numPlayers >= MIN_PLAYERS && readyCount === numPlayers;
  const showBanSuggestions =
    banOpen && (banSearching || banSuggestions.length > 0);

  if (room.isMatchmaking) {
    return (
      <main className="dot-bg flex flex-1 items-start justify-center bg-warm-cream px-4 pt-8 pb-32 sm:px-6 sm:pt-10 sm:pb-36">
        <div className="w-full max-w-[1150px] grid grid-cols-12 gap-6 items-start">
          {/* Left Column: Matchmaking Info & Track */}
          <div className="col-span-12 md:col-span-5 flex flex-col gap-6 w-full">
            {/* ====== Ranked Matchmaking Header ====== */}
            <section className="relative overflow-hidden flex flex-col items-center gap-4 p-0 text-center w-full rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white text-charcoal-text">
              <div className="flex flex-col items-center gap-3 px-6 py-5 w-full">
                <span className="rounded-full border border-charcoal-text bg-lime-accent px-3 py-0.5 text-xs font-black text-charcoal-text">
                  Ranked
                </span>
                <h1 className="font-black tracking-tight text-charcoal-text text-xl">
                  {uiLanguage === "en" ? "Ranked Lobby" : "Lobi Ranked"}
                </h1>

                <div className="flex items-center gap-6 border-y border-warm-gray py-2.5 px-6 w-full justify-center font-mono">
                  <div className="flex flex-col items-center">
                    <span className="text-[11px] font-bold text-medium-gray">Rata-rata Elo</span>
                    <span className="font-black text-xl text-charcoal-text tabular-nums">{Math.round(room.averageElo ?? 1200)}</span>
                  </div>
                  <div className="w-px h-8 bg-warm-gray" />
                  <div className="flex flex-col items-center">
                    <span className="text-[11px] font-bold text-medium-gray">Pemain</span>
                    <span className="font-black text-xl text-charcoal-text tabular-nums">{room.players.length}/{MAX_PLAYERS}</span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 mt-1">
                  <AudioToggleWidget />
                  <button
                    type="button"
                    onClick={handleLeave}
                    disabled={leaving}
                    className="rounded-full border-2 border-charcoal-text border-b-3 bg-burnt-orange px-5 py-2 text-xs font-extrabold text-pure-white transition hover:brightness-105 active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                  >
                    {leaving ? (uiLanguage === "en" ? "Cancelling..." : "Membatalkan...") : t.cancelMatchmaking}
                  </button>
                </div>
              </div>
            </section>

            {/* ====== Rute Pertempuran ====== */}
            <section className="flex flex-col gap-4 p-5 bg-pure-white w-full rounded-2xl border-2 border-charcoal-text border-b-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-black text-charcoal-text text-lg">
                  {uiLanguage === "en" ? "Ranked Battle Route" : "Rute Pertempuran Ranked"}
                </h2>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-charcoal-text bg-lime-accent px-2.5 py-0.5 text-xs font-extrabold text-charcoal-text">
                    <Sword size={12} weight="bold" />
                    <span>Ranked</span>
                  </span>
                  <LanguagePill language={language} uiLanguage={uiLanguage} />
                  <GameModePill gameMode={gameMode} uiLanguage={uiLanguage} />
                </div>
                
                <div className="flex flex-col gap-3 p-4 bg-warm-cream/70 border border-warm-gray text-charcoal-text rounded-xl">
                  <div className="flex items-center justify-between border-b border-warm-gray pb-2">
                    <span className="text-xs font-extrabold text-charcoal-text flex items-center gap-1">
                      <Target size={13} weight="bold" />
                      <span>{uiLanguage === "en" ? "Selected Articles" : "Artikel Terpilih"}</span>
                    </span>
                    <span className="text-[11px] font-semibold text-medium-gray">
                      {uiLanguage === "en" ? "Fewest clicks wins" : "Klik paling sedikit menang"}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-stretch justify-between gap-3">
                    {/* Start Box */}
                    <div className="flex-1 bg-pure-white border border-warm-gray p-3 rounded-xl flex flex-col gap-1">
                      <span className="self-start bg-light-beige text-charcoal-text font-extrabold text-[11px] px-2 py-0.5 rounded-full">
                        {uiLanguage === "en" ? "Start" : "Awal"}
                      </span>
                      <span className="font-extrabold text-charcoal-text text-sm leading-snug break-words">
                        {(room.startArticle || t.loadingArticle).replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="flex items-center justify-center shrink-0 self-center text-medium-gray font-black text-base">
                      ➔
                    </div>

                    {/* Destination Box */}
                    <div className="flex-1 bg-pure-white border-2 border-charcoal-text p-3 rounded-xl flex flex-col gap-1">
                      <span className="self-start bg-lime-accent text-charcoal-text font-extrabold text-[11px] px-2 py-0.5 rounded-full">
                        {uiLanguage === "en" ? "Target" : "Tujuan"}
                      </span>
                      <span className="font-extrabold text-charcoal-text text-sm leading-snug break-words">
                        {(room.endArticle || t.loadingArticle).replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Players & Action Section */}
          <div className="col-span-12 md:col-span-7 flex flex-col gap-6 w-full">
            {/* ====== Pemain ====== */}
            <section className="flex flex-col gap-4 p-6 bg-pure-white text-charcoal-text w-full rounded-2xl border-2 border-charcoal-text border-b-4">
              <div className="flex items-center justify-between border-b border-warm-gray pb-3">
                <h2 className="font-black text-lg text-charcoal-text">
                  {uiLanguage === "en" ? "Players" : "Pemain"}
                </h2>
                <span className={`font-mono font-black text-xs px-2.5 py-0.5 rounded-full ${allReady ? "bg-lime-accent text-charcoal-text" : "bg-burnt-orange/15 text-burnt-orange"}`}>
                  {readyCount}/{numPlayers} READY
                </span>
              </div>

              {/* Player Grid */}
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {room.players.map((p) => (
                  <li key={p.clientId}>
                    <VersusCard
                      player={p}
                      isMe={p.clientId === currentClientId}
                      uiLanguage={uiLanguage}
                    />
                  </li>
                ))}
                {/* Empty slots */}
                {Array.from({ length: MAX_PLAYERS - room.players.length }).map(
                  (_, i) => (
                    <li key={`empty-${i}`}>
                      <VersusEmptyCard uiLanguage={uiLanguage} />
                    </li>
                  ),
                )}
              </ul>
            </section>

            {/* ====== Action (Mencari Lawan & Tombol Siap) ====== */}
            <section className="flex flex-col gap-3 w-full">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-4 py-3 text-xs font-bold text-burnt-orange"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-4">
                {room.players.length < 2 ? (
                  <div className="flex flex-col items-center justify-center gap-2 text-center p-6 bg-pure-white rounded-2xl border-2 border-charcoal-text border-b-4 text-charcoal-text">
                    <div className="flex items-center gap-2">
                      <span className="bg-burnt-orange pd-pulse inline-block shrink-0 rounded-full w-3 h-3" />
                      <span className="font-black text-base">{t.findingOpponent}</span>
                    </div>
                    <p className="text-xs text-medium-gray font-semibold">
                      {t.waitingPlayers}
                    </p>
                  </div>
                ) : readyCountdown !== null ? (
                  <div className="flex flex-col gap-3 p-5 bg-pure-white rounded-2xl border-2 border-charcoal-text border-b-4 text-charcoal-text">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-burnt-orange pd-pulse inline-block shrink-0 rounded-full w-2.5 h-2.5" />
                        <span className="font-black text-sm">
                          {uiLanguage === "en" ? "Ready Countdown" : "Hitung Mundur Bersiap"}
                        </span>
                      </div>
                      <span className="font-mono font-black text-sm bg-charcoal-text text-lime-accent px-2.5 py-0.5 rounded-full">
                        {readyCountdown}s
                      </span>
                    </div>
                    
                    <div className="w-full h-3 bg-light-beige border border-warm-gray rounded-full overflow-hidden flex p-0.5 gap-0.5">
                      {Array.from({ length: 30 }).map((_, idx) => {
                        const isActive = idx < (readyCountdown ?? 0);
                        return (
                          <div 
                            key={idx}
                            className={`flex-1 h-full rounded-xs transition-all duration-300 ${
                              isActive 
                                ? (readyCountdown !== null && readyCountdown <= 10 
                                  ? "bg-burnt-orange animate-pulse" 
                                  : "bg-charcoal-text") 
                                : "bg-transparent"
                            }`}
                          />
                        );
                      })}
                    </div>
                    
                    <p className="text-xs text-medium-gray font-medium">
                      {uiLanguage === "en" 
                        ? "Click Ready before time runs out." 
                        : "Klik Siap Bermain sebelum waktu habis."}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 text-center p-6 bg-pure-white rounded-2xl border-2 border-charcoal-text border-b-4 text-charcoal-text">
                    <div className="border-charcoal-text border-t-transparent animate-spin rounded-full w-6 h-6 border-3" />
                    <span className="font-black text-base text-charcoal-text">{t.startingMatch}</span>
                  </div>
                )}

                {room.players.length >= 2 && (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleToggleReady}
                      disabled={toggleReadyLoading}
                      className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3.5 text-center font-black text-base text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                    >
                      {toggleReadyLoading 
                        ? (uiLanguage === "en" ? "Processing..." : "Memproses...")
                        : room.players.find(p => p.clientId === currentClientId)?.ready
                          ? (uiLanguage === "en" ? "Ready" : "Saya Siap")
                          : (uiLanguage === "en" ? "Ready to Play" : "Siap Bermain")}
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  }

  const maxTeamSize = Math.max(
    room.players.filter((p) => p.team === "A").length,
    room.players.filter((p) => p.team === "B").length
  );
  const expectedCheckpoints = gameMode === "relay" ? Math.max(0, maxTeamSize - 1) : 0;

  return (
    <main className="dot-bg flex flex-1 items-start justify-center bg-warm-cream px-4 pt-6 pb-28 sm:px-6 sm:pt-8 sm:pb-32">
      <div className="flex w-full max-w-[660px] flex-col gap-4">
        {/* ====== 1. Room code poster (Custom Room) ====== */}
        <section className="relative flex flex-col items-center gap-3 overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white px-6 py-7 text-center text-charcoal-text">
          <span className="text-xs font-extrabold text-medium-gray">
            {t.roomCodeShare}
          </span>
          <div
            className="my-1 rounded-2xl border-2 border-charcoal-deep bg-charcoal-text px-8 py-3 font-mono font-black tabular-nums text-lime-accent"
            style={{
              fontSize: "clamp(36px, 9vw, 68px)",
              lineHeight: 1,
              letterSpacing: "0.15em",
            }}
            aria-label={`Kode room ${room.id}`}
          >
            {room.id}
          </div>
          <div className="z-10 mt-2 flex flex-wrap items-center justify-center gap-2.5 px-4">
            <AudioToggleWidget />
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-9 items-center justify-center rounded-full border-2 border-charcoal-text border-b-3 bg-lime-accent px-5 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
            >
              {copied ? t.copied : t.copyCode}
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex h-9 items-center justify-center rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
            >
              {shareStatus === "shared"
                ? t.shared
                : shareStatus === "copied"
                  ? t.linkCopied
                  : t.shareLink}
            </button>
            <button
              type="button"
              onClick={handleLeave}
              disabled={leaving}
              className="inline-flex h-9 items-center justify-center rounded-full border-2 border-charcoal-text border-b-3 bg-burnt-orange px-5 text-xs font-extrabold text-pure-white transition hover:brightness-105 active:translate-y-0.5 cursor-pointer disabled:opacity-60"
            >
              {leaving ? t.leaving : t.leave}
            </button>
          </div>
        </section>

        {/* ====== 2. Players & Quick Start Action ====== */}
        <section className="flex flex-col gap-3.5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5">
          <div className="flex items-center justify-between border-b border-warm-gray pb-3">
            <h2 className="text-base font-black text-charcoal-text">
              {t.players}
            </h2>
            <span className="inline-flex h-6 items-center rounded-full border border-charcoal-text/20 bg-light-beige px-2.5 font-mono text-xs font-extrabold tabular-nums text-charcoal-text">
              {room.players.length}/{MAX_PLAYERS}
            </span>
          </div>

          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {room.players.map((p) => (
              <PlayerSlot
                key={p.clientId}
                username={p.username}
                isMe={p.clientId === currentClientId}
                isHost={p.isHost}
                elo={p.elo}
                ready={p.ready}
                isMatchmaking={room.isMatchmaking}
                uiLanguage={uiLanguage}
                gameMode={room.gameMode}
                team={p.team}
                clientId={p.clientId}
                onChangeTeam={handleChangeTeam}
                isRoomHost={isHost}
                startArticle={startArticle}
                endArticle={endArticle}
                checkpoints={checkpoints}
              />
            ))}
            {room.players.length < MIN_PLAYERS && (
              <EmptySlot uiLanguage={uiLanguage} />
            )}
          </ul>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-3.5 py-2.5 text-xs font-bold text-burnt-orange"
            >
              <Warning size={15} weight="bold" className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-0.5">
            {isHost ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!canStart || starting}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-6 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:cursor-not-allowed disabled:border-warm-gray disabled:bg-light-beige disabled:text-medium-gray"
                >
                  {starting ? (uiLanguage === "en" ? "Starting..." : "Memulai…") : t.startGame}
                </button>
                {(!enoughPlayers || !articlesValid) && (
                  <p className="text-center text-xs font-semibold text-medium-gray">
                    {!enoughPlayers
                      ? t.needMinPlayers.replace("{count}", String(MIN_PLAYERS))
                      : t.determineArticles}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-11 items-center justify-center gap-2.5 rounded-full border-2 border-warm-gray bg-warm-cream/60 px-4 text-xs font-extrabold text-charcoal-text">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-burnt-orange pd-pulse" />
                <span>{t.waitingHost}</span>
              </div>
            )}
          </div>
        </section>

        {/* ====== 3. Compact Game Topic & Route Setup ====== */}
        <section className="flex flex-col gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-warm-gray pb-3">
            <h2 className="flex items-center gap-2 text-base font-black text-charcoal-text">
              <Book size={18} weight="bold" />
              <span>{t.gameTopic}</span>
            </h2>
            {isHost && (
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-light-beige px-2.5 text-[11px] font-bold text-charcoal-text">
                <Gear size={12} weight="bold" />
                <span>{t.hostSettings}</span>
              </span>
            )}
          </div>

          {isHost ? (
            <div className="flex flex-col gap-3.5">
              {/* Compact 3-column row: Language Dropdown + Mode Dropdown + Surprise Me */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lobby-lang-select" className="text-xs font-extrabold text-charcoal-text">
                    {t.wikipediaLanguage}
                  </label>
                  <div className="relative">
                    <select
                      id="lobby-lang-select"
                      value={language}
                      disabled={starting}
                      onChange={(e) => {
                        const next = e.target.value as WikiLanguage;
                        setLanguage(next);
                        setStartArticle("");
                        setEndArticle("");
                        if (saveTimer.current) {
                          window.clearTimeout(saveTimer.current);
                          saveTimer.current = null;
                        }
                        void saveArticles("", "", next, gameMode);
                      }}
                      className="h-10 w-full cursor-pointer appearance-none rounded-xl border-2 border-charcoal-text bg-pure-white pr-8 pl-3 text-xs font-extrabold text-charcoal-text focus:border-charcoal-deep focus:outline-none disabled:opacity-60"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} ({opt.value.toUpperCase()})
                        </option>
                      ))}
                    </select>
                    <CaretDown
                      size={14}
                      weight="bold"
                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-text"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lobby-mode-select" className="text-xs font-extrabold text-charcoal-text">
                    {t.gameMode}
                  </label>
                  <div className="relative">
                    <select
                      id="lobby-mode-select"
                      value={gameMode}
                      disabled={starting}
                      onChange={(e) => {
                        const next = e.target.value as "competitive" | "casual" | "relay";
                        setGameMode(next);
                        if (saveTimer.current) {
                          window.clearTimeout(saveTimer.current);
                          saveTimer.current = null;
                        }
                        void saveArticles(startArticle, endArticle, language, next);
                      }}
                      className="h-10 w-full cursor-pointer appearance-none rounded-xl border-2 border-charcoal-text bg-pure-white pr-8 pl-3 text-xs font-extrabold text-charcoal-text focus:border-charcoal-deep focus:outline-none disabled:opacity-60"
                    >
                      <option value="competitive">Competitive</option>
                      <option value="casual">{t.casual}</option>
                      {process.env.NODE_ENV !== "production" && (
                        <option value="relay">{uiLanguage === "en" ? "Relay" : "Estafet"}</option>
                      )}
                    </select>
                    <CaretDown
                      size={14}
                      weight="bold"
                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-text"
                    />
                  </div>
                </div>

                <div className="col-span-2 flex flex-col justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={handleSurpriseMe}
                    disabled={surprising || starting}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border-2 border-charcoal-text border-b-3 bg-lime-accent px-4 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                  >
                    <Shuffle size={14} weight="bold" />
                    <span>{surprising ? t.searching : t.surpriseMe}</span>
                  </button>
                </div>
              </div>

              {/* Preset Challenge Dropdown */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="challenge-select" className="flex items-center gap-1.5 text-xs font-extrabold text-charcoal-text">
                  <Trophy size={13} weight="bold" />
                  <span>{t.readyChallenges}</span>
                </label>
                <div className="relative">
                  <select
                    id="challenge-select"
                    disabled={starting}
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleSelectPack(e.target.value);
                      }
                    }}
                    className="h-10 w-full cursor-pointer appearance-none rounded-xl border-2 border-charcoal-text bg-pure-white pr-8 pl-3 text-xs font-bold text-charcoal-text focus:border-charcoal-deep focus:outline-none disabled:opacity-60"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      {uiLanguage === "en" ? "Or pick a preset challenge..." : "Atau pilih tantangan siap pakai..."}
                    </option>
                    {getPacksByLanguage(language).map((pack) => (
                      <option key={pack.id} value={pack.id}>
                        {pack.name} — {pack.description}
                      </option>
                    ))}
                  </select>
                  <CaretDown
                    size={14}
                    weight="bold"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-text"
                  />
                </div>
              </div>

              {/* Side-by-side Start & Target Article Inputs */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ArticleAutocomplete
                  id="start-article"
                  label={t.startArticle}
                  placeholder={
                    language === "en" ? "e.g. Fried Rice" : "Contoh: Nasi Goreng"
                  }
                  value={startArticle}
                  language={language}
                  onChange={(next) => {
                    setStartArticle(next);
                    scheduleSave(next, endArticle, language, gameMode, undefined, checkpoints);
                  }}
                  disabled={starting}
                  uiLanguage={uiLanguage}
                />

                <ArticleAutocomplete
                  id="end-article"
                  label={t.destinationArticle}
                  placeholder={
                    language === "en" ? "e.g. Sukarno" : "Contoh: Soekarno"
                  }
                  value={endArticle}
                  language={language}
                  onChange={(next) => {
                    setEndArticle(next);
                    scheduleSave(startArticle, next, language, gameMode, undefined, checkpoints);
                  }}
                  disabled={starting}
                  uiLanguage={uiLanguage}
                />
              </div>

              {expectedCheckpoints > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Array.from({ length: expectedCheckpoints }).map((_, index) => (
                    <ArticleAutocomplete
                      key={`cp-${index}`}
                      id={`checkpoint-${index}`}
                      label={`Checkpoint ${index + 1}`}
                      placeholder={
                        language === "en" ? "e.g. Jakarta" : "Contoh: Jakarta"
                      }
                      value={checkpoints[index] || ""}
                      language={language}
                      onChange={(next) => {
                        const newCps = [...checkpoints];
                        newCps[index] = next;
                        while (newCps.length < expectedCheckpoints) newCps.push("");
                        setCheckpoints(newCps);
                        scheduleSave(startArticle, endArticle, language, gameMode, undefined, newCps);
                      }}
                      disabled={starting}
                      uiLanguage={uiLanguage}
                    />
                  ))}
                </div>
              )}

              {!articlesValid && (trimmedStart || trimmedEnd) && (
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-burnt-orange">
                  <Warning size={14} weight="bold" />
                  <span>{t.chooseDifferent}</span>
                </p>
              )}

              {/* Collapsible Advanced / Custom Rules Accordion */}
              <details className="group rounded-xl border-2 border-warm-gray bg-warm-cream/40 transition open:border-charcoal-text/40">
                <summary className="flex h-10 cursor-pointer list-none items-center justify-between px-3.5 text-xs font-extrabold text-charcoal-text">
                  <span className="flex items-center gap-2">
                    <Gear size={14} weight="bold" />
                    <span>{uiLanguage === "en" ? "Custom Rules (Optional)" : "Aturan Kustom (Opsional)"}</span>
                    {(clickLimit > 0 || timeLimit > 0 || bannedArticles.length > 0) && (
                      <span className="rounded-full border border-charcoal-text bg-lime-accent px-2 py-0.5 text-[11px] font-black text-charcoal-text">
                        {uiLanguage === "en" ? "Active" : "Aktif"}
                      </span>
                    )}
                  </span>
                  <CaretDown
                    size={14}
                    weight="bold"
                    className="transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="flex flex-col gap-3 border-t border-warm-gray px-3.5 pt-3 pb-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-extrabold text-charcoal-text">
                        {uiLanguage === "en" ? "Click Limit" : "Batas Klik"}
                      </label>
                      <div className="relative">
                        <select
                          value={clickLimit}
                          onChange={(e) => handleClickLimitChange(Number(e.target.value))}
                          className="h-10 w-full cursor-pointer appearance-none rounded-xl border-2 border-charcoal-text bg-pure-white pr-8 pl-3 text-xs font-bold text-charcoal-text focus:outline-none"
                        >
                          <option value={0}>{uiLanguage === "en" ? "Unlimited" : "Tanpa Batas"}</option>
                          <option value={5}>5 {uiLanguage === "en" ? "clicks" : "klik"}</option>
                          <option value={10}>10 {uiLanguage === "en" ? "clicks" : "klik"}</option>
                          <option value={15}>15 {uiLanguage === "en" ? "clicks" : "klik"}</option>
                          <option value={20}>20 {uiLanguage === "en" ? "clicks" : "klik"}</option>
                        </select>
                        <CaretDown
                          size={14}
                          weight="bold"
                          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-text"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-extrabold text-charcoal-text">
                        {uiLanguage === "en" ? "Time Limit" : "Batas Waktu"}
                      </label>
                      <div className="relative">
                        <select
                          value={timeLimit}
                          onChange={(e) => handleTimeLimitChange(Number(e.target.value))}
                          className="h-10 w-full cursor-pointer appearance-none rounded-xl border-2 border-charcoal-text bg-pure-white pr-8 pl-3 text-xs font-bold text-charcoal-text focus:outline-none"
                        >
                          <option value={0}>{uiLanguage === "en" ? "Unlimited" : "Tanpa Batas"}</option>
                          <option value={60}>1 {uiLanguage === "en" ? "minute" : "menit"}</option>
                          <option value={120}>2 {uiLanguage === "en" ? "minutes" : "menit"}</option>
                          <option value={180}>3 {uiLanguage === "en" ? "minutes" : "menit"}</option>
                          <option value={300}>5 {uiLanguage === "en" ? "minutes" : "menit"}</option>
                        </select>
                        <CaretDown
                          size={14}
                          weight="bold"
                          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-charcoal-text"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-charcoal-text">
                      <Prohibit size={13} weight="bold" />
                      <span>{uiLanguage === "en" ? "Ban Wikipedia Articles" : "Larang Artikel Wikipedia"}</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={banInput}
                          onChange={(e) => setBanInput(e.target.value)}
                          onFocus={() => setBanOpen(true)}
                          onBlur={() => window.setTimeout(() => setBanOpen(false), 120)}
                          onKeyDown={handleBanKeyDown}
                          placeholder={
                            uiLanguage === "en"
                              ? "Type article name & press enter..."
                              : "Ketik nama artikel & tekan enter..."
                          }
                          className="h-10 w-full rounded-xl border-2 border-charcoal-text bg-pure-white px-3 text-xs font-semibold text-charcoal-text placeholder:text-medium-gray/60 focus:outline-none"
                          autoComplete="off"
                          spellCheck={false}
                        />

                        {showBanSuggestions && (
                          <ul
                            className="absolute top-full z-20 mt-1 max-h-[200px] w-full overflow-y-auto rounded-xl border-2 border-charcoal-text bg-pure-white shadow-lg"
                            role="listbox"
                          >
                            {banSearching && banSuggestions.length === 0 && (
                              <li className="px-3 py-2 text-xs text-medium-gray">
                                {translations[uiLanguage].searching}
                              </li>
                            )}
                            {banSuggestions.map((title) => (
                              <li
                                key={title}
                                role="option"
                                aria-selected={bannedArticles.includes(title)}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleAddBannedArticle(title);
                                  setBanOpen(false);
                                }}
                                className="cursor-pointer border-b border-warm-gray px-3 py-2 text-xs font-semibold text-charcoal-text last:border-b-0 hover:bg-light-beige"
                              >
                                {title}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddBannedArticle(banInput)}
                        className="inline-flex h-10 items-center justify-center rounded-full border-2 border-charcoal-text border-b-3 bg-charcoal-text px-5 text-xs font-extrabold text-warm-cream transition hover:bg-charcoal-deep cursor-pointer"
                      >
                        {uiLanguage === "en" ? "Ban" : "Larang"}
                      </button>
                    </div>

                    {bannedArticles.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {bannedArticles.map((art, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 rounded-full bg-burnt-orange px-2.5 py-1 text-xs font-bold text-pure-white"
                          >
                            <span>{art}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveBannedArticle(idx)}
                              className="font-extrabold text-pure-white hover:text-lime-accent cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </details>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <LanguagePill language={room.language ?? "id"} uiLanguage={uiLanguage} />
                <GameModePill gameMode={room.gameMode ?? "competitive"} uiLanguage={uiLanguage} />
                {clickLimit > 0 && (
                  <span className="rounded-full bg-light-beige px-2.5 py-1 text-xs font-bold text-charcoal-text">
                    Max {clickLimit} {uiLanguage === "en" ? "clicks" : "klik"}
                  </span>
                )}
                {timeLimit > 0 && (
                  <span className="rounded-full bg-light-beige px-2.5 py-1 text-xs font-bold text-charcoal-text">
                    {timeLimit / 60} {uiLanguage === "en" ? "min" : "menit"}
                  </span>
                )}
              </div>
              <ArticlePreview
                start={room.startArticle}
                end={room.endArticle}
                empty={t.hostNotChosen}
                uiLanguage={uiLanguage}
              />
              {bannedArticles.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-bold text-medium-gray">
                    {uiLanguage === "en" ? "Banned:" : "Dilarang:"}
                  </span>
                  {bannedArticles.map((art, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full border border-burnt-orange bg-burnt-orange/15 px-2.5 py-0.5 text-xs font-bold text-burnt-orange"
                    >
                      <Prohibit size={12} weight="bold" />
                      <span>{art}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// ============================================================
// Sub-components
// ============================================================

function LanguagePill({ language, uiLanguage }: { language: WikiLanguage; uiLanguage: "id" | "en" }) {
  const opt = LANGUAGE_OPTIONS.find((o) => o.value === language);
  if (!opt) return null;
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-charcoal-text/20 bg-light-beige px-3 text-xs font-extrabold text-charcoal-text">
      <span className="text-medium-gray">{uiLanguage === "en" ? "Wiki:" : "Wiki:"}</span>
      <span>{opt.label}</span>
    </span>
  );
}

function GameModePill({ gameMode, uiLanguage }: { gameMode: "competitive" | "casual" | "relay"; uiLanguage: "id" | "en" }) {
  const isCompetitive = gameMode === "competitive";
  const t = translations[uiLanguage];
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-charcoal-text/20 bg-light-beige px-3 text-xs font-extrabold text-charcoal-text">
      {isCompetitive ? (
        <Trophy size={13} weight="bold" />
      ) : gameMode === "relay" ? (
        <PersonSimpleRun size={13} weight="bold" />
      ) : (
        <Coffee size={13} weight="bold" />
      )}
      <span>{isCompetitive ? t.competitive : gameMode === "relay" ? (uiLanguage === "en" ? "Relay" : "Estafet") : t.casual}</span>
    </span>
  );
}

function PlayerSlot({
  username,
  isMe,
  isHost,
  elo,
  ready,
  isMatchmaking,
  uiLanguage,
  gameMode,
  team,
  onChangeTeam,
  clientId,
  isRoomHost,
  startArticle,
  endArticle,
  checkpoints,
}: {
  username: string;
  isMe: boolean;
  isHost: boolean;
  elo?: number;
  ready?: boolean;
  isMatchmaking?: boolean;
  uiLanguage: "id" | "en";
  gameMode?: "competitive" | "casual" | "relay";
  team?: "A" | "B";
  onChangeTeam?: (clientId: string, team: "A" | "B") => void;
  clientId: string;
  isRoomHost?: boolean;
  startArticle?: string;
  endArticle?: string;
  checkpoints?: string[];
}) {
  const color = avatarColor(username);

  let tierName = "";
  if (isMatchmaking && elo !== undefined) {
    if (elo < 1100) {
      tierName = uiLanguage === "en" ? "Novice" : "Pemula";
    } else if (elo < 1300) {
      tierName = uiLanguage === "en" ? "Explorer" : "Penjelajah";
    } else {
      tierName = uiLanguage === "en" ? "Speedrunner" : "Legenda";
    }
  }

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-charcoal-text transition ${
        isMe ? "border-charcoal-text bg-light-beige/70" : "border-warm-gray bg-pure-white"
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-charcoal-text text-xs font-extrabold uppercase text-pure-white"
        style={{ background: color }}
        aria-hidden="true"
      >
        {initials(username)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm font-extrabold text-charcoal-text">
          <Link
            href={`/profile/${username}`}
            target="_blank"
            className="truncate hover:underline cursor-pointer"
          >
            {username}
          </Link>
          {isMe && (
            <span className="shrink-0 rounded-full border border-charcoal-text bg-lime-accent px-2 py-0.5 text-[11px] font-black text-charcoal-text leading-none">
              {uiLanguage === "en" ? "YOU" : "KAMU"}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-medium-gray">
          <span className="inline-flex items-center gap-1 font-semibold">
            {isHost && <Crown size={12} weight="fill" className="text-burnt-orange" />}
            <span>{isHost ? "Host" : (uiLanguage === "en" ? "Player" : "Pemain")}</span>
          </span>

          {isMatchmaking && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                ready
                  ? "border border-charcoal-text bg-lime-accent text-charcoal-text"
                  : "bg-burnt-orange/15 text-burnt-orange"
              }`}
            >
              {ready
                ? (uiLanguage === "en" ? "Ready" : "Siap")
                : (uiLanguage === "en" ? "Preparing" : "Bersiap")}
            </span>
          )}

          {gameMode === "relay" && (
            <div className="ml-1 flex items-center gap-1">
              <span className="text-xs font-bold">
                {uiLanguage === "en" ? "Team:" : "Tim:"}
              </span>
              {isRoomHost || isMe ? (
                <div className="flex overflow-hidden rounded-lg border border-charcoal-text">
                  <button
                    onClick={() => onChangeTeam?.(clientId, "A")}
                    className={`px-2 py-0.5 text-xs font-black transition-colors cursor-pointer ${
                      team === "A" || !team ? "bg-burnt-orange text-pure-white" : "bg-pure-white text-charcoal-text hover:bg-light-beige"
                    }`}
                  >
                    A
                  </button>
                  <button
                    onClick={() => onChangeTeam?.(clientId, "B")}
                    className={`border-l border-charcoal-text px-2 py-0.5 text-xs font-black transition-colors cursor-pointer ${
                      team === "B" ? "bg-charcoal-text text-pure-white" : "bg-pure-white text-charcoal-text hover:bg-light-beige"
                    }`}
                  >
                    B
                  </button>
                </div>
              ) : (
                <span className={`rounded-full px-2 py-0.5 text-xs font-black ${
                  team === "B" ? "bg-charcoal-text text-pure-white" : "bg-burnt-orange text-pure-white"
                }`}>
                  {team || "A"}
                </span>
              )}
            </div>
          )}

          {elo !== undefined && (
            <span className="rounded-full bg-light-beige px-2 py-0.5 font-mono text-[11px] font-bold text-charcoal-text">
              {elo} ELO
            </span>
          )}

          {tierName && (
            <span className="rounded-full bg-light-beige px-2 py-0.5 text-[11px] font-bold text-charcoal-text">
              {tierName}
            </span>
          )}
        </div>
        {gameMode === "relay" && startArticle && endArticle && (
          <div className="mt-2 flex flex-wrap items-center gap-1 rounded-lg border border-warm-gray bg-warm-cream p-2 text-xs font-medium text-charcoal-text">
            <span className="rounded-full bg-lime-accent px-1.5 py-0.5 text-[11px] font-extrabold text-charcoal-text">Rute:</span>
            <span>{startArticle.replace(/_/g, " ")}</span>
            {checkpoints && checkpoints.length > 0 && checkpoints.map((cp, idx) => (
              <span key={`route-cp-${idx}`} className="flex items-center gap-1">
                <ArrowRight size={11} weight="bold" className="text-medium-gray" />
                <span className={cp ? "" : "italic text-medium-gray"}>{cp ? cp.replace(/_/g, " ") : `Checkpoint ${idx + 1}`}</span>
              </span>
            ))}
            <ArrowRight size={11} weight="bold" className="text-medium-gray" />
            <span>{endArticle.replace(/_/g, " ")}</span>
          </div>
        )}
      </div>
    </li>
  );
}

function EmptySlot({ uiLanguage }: { uiLanguage: "id" | "en" }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border-2 border-dashed border-warm-gray bg-warm-cream/40 px-3.5 py-2.5">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-warm-gray text-sm font-bold text-medium-gray"
        aria-hidden="true"
      >
        ?
      </span>
      <span className="text-xs font-semibold text-medium-gray">
        {uiLanguage === "en" ? "Waiting for friend..." : "Menunggu teman bergabung..."}
      </span>
    </li>
  );
}

function VersusCard({
  player,
  isMe,
  uiLanguage,
}: {
  player: { username: string; elo?: number; ready?: boolean; isBot?: boolean };
  isMe: boolean;
  uiLanguage: "id" | "en";
}) {
  const color = avatarColor(player.username);
  const elo = player.elo ?? 1200;

  let tierName = "";
  if (elo < 1100) {
    tierName = uiLanguage === "en" ? "Novice" : "Pemula";
  } else if (elo < 1300) {
    tierName = uiLanguage === "en" ? "Explorer" : "Penjelajah";
  } else {
    tierName = uiLanguage === "en" ? "Speedrunner" : "Legenda";
  }

  return (
    <Link
      href={`/profile/${player.username}`}
      target="_blank"
      className={`flex w-full items-center gap-3 rounded-xl border-2 bg-pure-white px-3.5 py-2.5 text-charcoal-text transition hover:bg-light-beige/50 cursor-pointer ${
        player.ready ? "border-charcoal-text" : "border-warm-gray"
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-charcoal-text text-xs font-black uppercase text-pure-white"
        style={{ background: color }}
      >
        {initials(player.username)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-charcoal-text">
          <span className="truncate">{player.username}</span>
          {isMe && (
            <span className="shrink-0 rounded-full border border-charcoal-text bg-lime-accent px-1.5 py-0.5 text-[11px] font-black text-charcoal-text leading-none">
              {uiLanguage === "en" ? "YOU" : "KAMU"}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono">
          <span className="text-xs font-bold text-charcoal-text">
            {elo} Elo
          </span>
          <span className="rounded-full bg-light-beige px-2 py-0.5 text-[11px] font-bold text-charcoal-text">
            {tierName}
          </span>
        </div>
      </div>

      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
          player.ready
            ? "border border-charcoal-text bg-lime-accent text-charcoal-text"
            : "bg-burnt-orange/15 text-burnt-orange"
        }`}
      >
        {player.ready
          ? (uiLanguage === "en" ? "Ready" : "Siap")
          : (uiLanguage === "en" ? "Not ready" : "Belum siap")}
      </span>
    </Link>
  );
}

function VersusEmptyCard({ uiLanguage }: { uiLanguage: "id" | "en" }) {
  return (
    <div className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-warm-gray bg-warm-cream/40 px-3.5 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-dashed border-warm-gray text-sm text-medium-gray">
        ?
      </span>
      <div className="min-w-0 flex-1">
        <span className="text-xs font-semibold text-medium-gray">
          {uiLanguage === "en" ? "Waiting for player..." : "Menunggu pemain..."}
        </span>
      </div>
      <span className="h-2 w-2 shrink-0 rounded-full bg-burnt-orange/70 animate-pulse" />
    </div>
  );
}

function ArticlePreview({
  start,
  end,
  empty = "",
  uiLanguage,
}: {
  start: string;
  end: string;
  empty?: string;
  uiLanguage: "id" | "en";
}) {
  if (!start || !end) {
    if (empty) {
      return (
        <p className="rounded-xl border border-dashed border-warm-gray bg-warm-cream/50 px-4 py-3 text-center text-xs font-semibold text-medium-gray">
          {empty}
        </p>
      );
    }
    return null;
  }
  return (
    <div className="grid grid-cols-1 items-center gap-2.5 rounded-xl border border-warm-gray bg-warm-cream/60 p-3.5 text-charcoal-text sm:grid-cols-[1fr_auto_1fr]">
      <div className="min-w-0 rounded-lg border border-warm-gray bg-pure-white p-2.5">
        <span className="inline-block rounded-full bg-light-beige px-2 py-0.5 text-[11px] font-extrabold text-charcoal-text">
          {uiLanguage === "en" ? "Start" : "Awal"}
        </span>
        <p className="mt-1 truncate text-sm font-extrabold text-charcoal-text">
          {start.replace(/_/g, " ")}
        </p>
      </div>

      <div className="flex items-center justify-center text-medium-gray">
        <ArrowRight size={16} weight="bold" className="rotate-90 sm:rotate-0" />
      </div>

      <div className="min-w-0 rounded-lg border-2 border-charcoal-text bg-pure-white p-2.5">
        <span className="inline-block rounded-full bg-lime-accent px-2 py-0.5 text-[11px] font-extrabold text-charcoal-text">
          {uiLanguage === "en" ? "Target" : "Tujuan"}
        </span>
        <p className="mt-1 truncate text-sm font-extrabold text-charcoal-text">
          {end.replace(/_/g, " ")}
        </p>
      </div>
    </div>
  );
}

interface ArticleAutocompleteProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  language: WikiLanguage;
  onChange: (next: string) => void;
  disabled?: boolean;
  uiLanguage: "id" | "en";
}

function ArticleAutocomplete({
  id,
  label,
  placeholder,
  value,
  language,
  onChange,
  disabled,
  uiLanguage,
}: ArticleAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<number | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    const q = value.trim();
    if (debounceRef.current) window.clearTimeout(debounceRef.current);

    if (q.length < 2) {
      debounceRef.current = window.setTimeout(() => {
        setSuggestions([]);
        setSearching(false);
      }, 0);
      return;
    }

    const myReqId = ++reqIdRef.current;
    debounceRef.current = window.setTimeout(async () => {
      setSearching(true);
      const result = await searchArticles(q, language).catch(
        () => [] as string[],
      );
      if (myReqId !== reqIdRef.current) return;
      setSuggestions(result);
      setSearching(false);
    }, 250);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [value, language]);

  const showSuggestions =
    open && (searching || suggestions.length > 0) && !disabled;

  return (
    <div className="relative flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-extrabold text-charcoal-text"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        spellCheck={false}
        className="h-10 w-full rounded-xl border-2 border-charcoal-text bg-pure-white px-3 text-xs font-bold text-charcoal-text placeholder:text-medium-gray/60 focus:border-charcoal-deep focus:outline-none disabled:opacity-60"
      />

      {showSuggestions && (
        <ul
          className="absolute top-full z-20 mt-1 max-h-[240px] w-full overflow-y-auto rounded-xl border-2 border-charcoal-text bg-pure-white shadow-lg"
          role="listbox"
        >
          {searching && suggestions.length === 0 && (
            <li className="px-3 py-2 text-xs text-medium-gray">
              {translations[uiLanguage].searching}
            </li>
          )}
          {suggestions.map((title) => (
            <li
              key={title}
              role="option"
              aria-selected={title === value}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(title);
                setOpen(false);
              }}
              className="cursor-pointer border-b border-warm-gray px-3 py-2 text-xs font-semibold text-charcoal-text last:border-b-0 hover:bg-light-beige"
            >
              {title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
