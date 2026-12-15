"use client";

import { useEffect, useRef } from "react";
import { X } from "@phosphor-icons/react";
import type { WikiLanguage } from "@/lib/types";
import { LANGUAGE_OPTIONS } from "@/lib/wikipedia";

export type SheetMode = "ranked" | "mabar" | "solo" | "invite" | null;

interface ModeSheetProps {
  sheetMode: SheetMode;
  uiLang: "id" | "en";
  username: string;
  maxUsernameLength: number;
  roomCode: string;
  invitedTo: string | null;
  language: WikiLanguage;
  loggedInUsername: string | null;
  busy: boolean;
  actionMode: "idle" | "creating" | "joining" | "matchmaking";
  error: string | null;
  focusRoomCode?: boolean;
  onUsernameChange: (v: string) => void;
  onRoomCodeChange: (v: string) => void;
  onLanguageChange: (lang: WikiLanguage) => void;
  onMatchmaking: () => void;
  onCreate: () => void;
  onJoin: () => void;
  onSolo: () => void;
  onOpenAuth: () => void;
  onClose: () => void;
}

export default function ModeSheet({
  sheetMode,
  uiLang,
  username,
  maxUsernameLength,
  roomCode,
  invitedTo,
  language,
  loggedInUsername,
  busy,
  actionMode,
  error,
  focusRoomCode = false,
  onUsernameChange,
  onRoomCodeChange,
  onLanguageChange,
  onMatchmaking,
  onCreate,
  onJoin,
  onSolo,
  onOpenAuth,
  onClose,
}: ModeSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const roomInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (sheetMode) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [sheetMode]);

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

  useEffect(() => {
    if (sheetMode === "mabar" && focusRoomCode) {
      window.setTimeout(() => roomInputRef.current?.focus(), 60);
    }
  }, [sheetMode, focusRoomCode]);

  const isEn = uiLang === "en";

  const titles: Record<Exclude<SheetMode, null>, string> = {
    ranked: isEn ? "Ranked Matchmaking" : "Cari Lawan (Ranked)",
    mabar: isEn ? "Multiplayer Party" : "Mabar dengan Teman",
    solo: isEn ? "Solo Practice" : "Latihan Solo",
    invite: isEn ? `Join Room ${invitedTo ?? ""}` : `Gabung Room ${invitedTo ?? ""}`,
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="mode-sheet-title"
      className="modern-dialog modern-dialog-sheet"
    >
      <div className="w-full max-w-[420px] rounded-t-3xl border-2 border-b-0 border-charcoal-text bg-pure-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-charcoal-text shadow-xl sm:rounded-2xl sm:border-b-4 sm:pb-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="mode-sheet-title" className="text-lg font-black tracking-tight">
            {sheetMode ? titles[sheetMode] : ""}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? "Close" : "Tutup"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-warm-gray text-charcoal-text transition hover:bg-light-beige cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {sheetMode && (
          <div className="flex flex-col gap-4">
            {sheetMode === "invite" && invitedTo && (
              <div className="rounded-xl border border-lime-soft bg-lime-accent/20 px-3.5 py-2.5 text-xs text-charcoal-text">
                <span className="font-bold">
                  {isEn ? "Room invitation:" : "Undangan room:"}{" "}
                </span>
                <span className="rounded bg-charcoal-text px-2 py-0.5 font-mono font-extrabold tracking-widest text-warm-cream">
                  {invitedTo}
                </span>
              </div>
            )}

            {/* Username input (not needed when ranked & guest — ranked requires login) */}
            {!(sheetMode === "ranked" && !loggedInUsername) && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="username" className="text-xs font-bold text-charcoal-text/80">
                    {isEn ? "Your name" : "Nama kamu"}
                  </label>
                  {!loggedInUsername && (
                    <span className="text-xs tabular-nums text-medium-gray">
                      {username.length}/{maxUsernameLength}
                    </span>
                  )}
                </div>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => onUsernameChange(e.target.value)}
                  maxLength={maxUsernameLength}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={isEn ? "e.g. Andi" : "Contoh: Andi"}
                  disabled={busy || !!loggedInUsername}
                  className="pd-input bg-pure-white text-sm font-semibold"
                />
              </div>
            )}

            {/* Wikipedia language selector (not needed for invite join — room already has a language) */}
            {sheetMode !== "invite" && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-charcoal-text/80">
                  {isEn ? "Wikipedia Language" : "Bahasa Wikipedia"}
                </span>
                <div
                  className="grid grid-cols-2 gap-1 rounded-xl border border-warm-gray bg-light-beige p-1"
                  role="radiogroup"
                  aria-label={isEn ? "Wikipedia Language" : "Bahasa Wikipedia"}
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = opt.value === language;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onLanguageChange(opt.value)}
                        disabled={busy}
                        className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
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
              </div>
            )}

            {/* Mode-specific actions */}
            {sheetMode === "ranked" && (
              <div className="flex flex-col gap-2.5 pt-1">
                {!loggedInUsername ? (
                  <>
                    <p className="text-xs leading-relaxed text-medium-gray">
                      {isEn
                        ? "Sign in to play Ranked 1v1 matches and track your ELO rating on the global leaderboard."
                        : "Masuk dulu untuk main Ranked 1v1 dan menyimpan skor ELO di papan peringkat global."}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
                    >
                      {isEn ? "Sign in to play Ranked" : "Masuk untuk main Ranked"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onMatchmaking}
                      disabled={busy}
                      className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                    >
                      {actionMode === "matchmaking"
                        ? isEn
                          ? "Finding opponent..."
                          : "Mencari lawan..."
                        : isEn
                          ? "Find Opponent"
                          : "Cari Lawan"}
                    </button>
                    <p className="text-center text-xs text-medium-gray">
                      {isEn
                        ? "Balanced real-time 1v1. ELO updates after every match."
                        : "1v1 seimbang realtime. Skor ELO berubah setiap pertandingan."}
                    </p>
                  </>
                )}
              </div>
            )}

            {sheetMode === "mabar" && (
              <div className="flex flex-col gap-3 pt-1">
                <button
                  type="button"
                  onClick={onCreate}
                  disabled={busy}
                  className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                >
                  {actionMode === "creating"
                    ? isEn
                      ? "Creating room..."
                      : "Membuat room..."
                    : isEn
                      ? "Create New Room"
                      : "Buat Room Baru"}
                </button>

                <div className="flex items-center gap-3" aria-hidden="true">
                  <div className="h-px flex-1 bg-warm-gray" />
                  <span className="text-xs font-semibold text-medium-gray">
                    {isEn ? "or join with code" : "atau gabung pakai kode"}
                  </span>
                  <div className="h-px flex-1 bg-warm-gray" />
                </div>

                <div className="flex gap-2">
                  <input
                    ref={roomInputRef}
                    id="roomCode"
                    type="text"
                    value={roomCode}
                    onChange={(e) => onRoomCodeChange(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        onJoin();
                      }
                    }}
                    maxLength={6}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={isEn ? "6-CHAR CODE" : "KODE 6 HURUF"}
                    disabled={busy}
                    className="pd-input flex-1 bg-pure-white text-center font-mono text-sm font-extrabold tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={onJoin}
                    disabled={busy}
                    className="rounded-xl border-2 border-charcoal-text border-b-4 bg-charcoal-text px-5 text-sm font-bold text-warm-cream transition hover:bg-charcoal-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                  >
                    {actionMode === "joining"
                      ? isEn
                        ? "Joining..."
                        : "Gabung..."
                      : isEn
                        ? "Join"
                        : "Gabung"}
                  </button>
                </div>
              </div>
            )}

            {sheetMode === "solo" && (
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onSolo}
                  disabled={busy}
                  className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                >
                  {isEn ? "Start Solo Practice" : "Mulai Latihan Solo"}
                </button>
                <p className="text-center text-xs text-medium-gray">
                  {isEn
                    ? "Practice routes at your own pace. Does not affect ELO."
                    : "Latihan rute santai tanpa memengaruhi rating ELO."}
                </p>
              </div>
            )}

            {sheetMode === "invite" && (
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onJoin}
                  disabled={busy}
                  className="w-full rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent py-3 text-sm font-extrabold text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 disabled:opacity-60 cursor-pointer"
                >
                  {actionMode === "joining"
                    ? isEn
                      ? "Joining..."
                      : "Bergabung..."
                    : isEn
                      ? "Join Now"
                      : "Gabung Sekarang"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-full border border-warm-gray py-2.5 text-xs font-bold text-medium-gray transition hover:bg-light-beige cursor-pointer"
                >
                  {isEn ? "Cancel" : "Batal"}
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 px-3.5 py-2.5 text-xs font-bold text-burnt-orange"
              >
                {error}
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
