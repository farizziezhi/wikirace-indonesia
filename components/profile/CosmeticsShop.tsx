"use client";

import { useState } from "react";
import { Check, Coins, Sparkle, SpeakerHigh } from "@phosphor-icons/react";
import { COSMETICS, type CosmeticItem, type CosmeticKind } from "@/lib/cosmetics";
import { previewVictorySfx } from "@/lib/race-audio";
import PlayerAvatar from "@/components/PlayerAvatar";

interface CosmeticsStats {
  points?: number;
  unlocked_cosmetics?: string[];
  equipped_avatar?: string;
  equipped_frame?: string;
  equipped_name_color?: string;
  equipped_confetti?: string;
  equipped_badge?: string;
  equipped_sfx?: string;
}

interface CosmeticsShopProps {
  uiLanguage: "id" | "en";
  username: string;
  stats: CosmeticsStats;
  isOwner: boolean;
  onStatsUpdated: (next: CosmeticsStats) => void;
  onToast: (msg: string) => void;
}

export default function CosmeticsShop({
  uiLanguage,
  username,
  stats,
  isOwner,
  onStatsUpdated,
  onToast,
}: CosmeticsShopProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const isEn = uiLanguage === "en";

  const points = stats.points ?? 0;
  const unlocked = new Set(stats.unlocked_cosmetics ?? []);
  const avatars = COSMETICS.filter((c) => c.kind === "avatar");
  const frames = COSMETICS.filter((c) => c.kind === "frame");
  const colors = COSMETICS.filter((c) => c.kind === "color");
  const confettis = COSMETICS.filter((c) => c.kind === "confetti");
  const badges = COSMETICS.filter((c) => c.kind === "badge");
  const sfxList = COSMETICS.filter((c) => c.kind === "sfx");

  async function handleAction(
    action: "buy" | "equip" | "unequip",
    item?: CosmeticItem,
    kind?: CosmeticKind,
  ) {
    if (!isOwner) return;
    const key = action === "unequip" ? `unequip-${kind}` : item?.id ?? "";
    setLoadingId(key);
    try {
      const res = await fetch("/api/profile/cosmetics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "unequip"
            ? { action, kind }
            : { action, cosmeticId: item?.id },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error ?? (isEn ? "Action failed." : "Gagal memproses."));
        return;
      }
      if (data.stats) {
        onStatsUpdated(data.stats);
      }
      if (action === "buy" && item) {
        onToast(
          isEn
            ? `Unlocked & equipped ${item.nameEn}!`
            : `${item.nameId} berhasil dibuka & dipasang!`,
        );
      } else if (action === "equip" && item) {
        onToast(
          isEn ? `Equipped ${item.nameEn}.` : `${item.nameId} dipasang.`,
        );
      } else {
        onToast(isEn ? "Cosmetic removed." : "Kosmetik dilepas.");
      }
    } catch {
      onToast(isEn ? "Network error." : "Gagal terhubung ke server.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5 text-charcoal-text">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-gray pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black">
            <Sparkle size={18} weight="bold" />
            <span>{isEn ? "Points & Profile Cosmetics" : "Poin & Kosmetik Profil"}</span>
          </h2>
          <p className="mt-0.5 text-xs text-medium-gray">
            {isEn
              ? "Earn WikiPoints from Daily Challenges (+100–200) and Ranked matches (+50 win / +20 play)."
              : "Dapatkan WikiPoints dari Tantangan Harian (+100–200) dan Ranked (+50 menang / +20 main)."}
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-text bg-lime-accent px-3.5 py-1.5 text-xs font-black tabular-nums">
          <Coins size={15} weight="bold" />
          <span>{points.toLocaleString()} pts</span>
        </div>
      </div>

      {/* Cute Character Avatars (16 items) */}
      <div className="mt-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Character Avatars (16)" : "Karakter Avatar (16)"}
          </h3>
          {isOwner && stats.equipped_avatar !== "initials" && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "avatar")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Use initials" : "Pakai inisial"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {avatars.map((item) => {
            const isFree = item.cost === 0;
            const owned = unlocked.has(item.id) || isFree;
            const activeAvatarId = stats.equipped_avatar || "avatar_wikibot";
            const equipped = activeAvatarId === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <PlayerAvatar
                  username={username}
                  avatarId={item.id}
                  frameId={stats.equipped_frame}
                  size="md"
                />
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-xs font-extrabold">
                    {isEn ? item.nameEn : item.nameId}
                  </span>
                  {isFree && !equipped && (
                    <span className="rounded-full bg-light-beige px-1.5 py-0.5 text-[11px] font-bold text-medium-gray">
                      {isEn ? "Free" : "Gratis"}
                    </span>
                  )}
                </div>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped
                      ? isEn
                        ? "Equipped"
                        : "Dipakai"
                      : owned
                        ? isEn
                          ? isFree
                            ? "Free"
                            : "Owned"
                          : isFree
                            ? "Gratis"
                            : "Dimiliki"
                        : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Avatar Frames */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Avatar Frames" : "Bingkai Avatar"}
          </h3>
          {isOwner && stats.equipped_frame && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "frame")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Reset default" : "Lepas bingkai"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {frames.map((item) => {
            const owned = unlocked.has(item.id);
            const equipped = stats.equipped_frame === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2.5 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-charcoal-text bg-pure-white text-xs font-black ${item.previewClass}`}
                  aria-hidden="true"
                >
                  {username.slice(0, 2).toUpperCase()}
                </div>
                <div className="text-xs font-extrabold">
                  {isEn ? item.nameEn : item.nameId}
                </div>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped
                      ? isEn
                        ? "Equipped"
                        : "Dipakai"
                      : owned
                        ? isEn
                          ? "Owned"
                          : "Dimiliki"
                        : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Name Colors */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Name Colors" : "Warna Nama"}
          </h3>
          {isOwner && stats.equipped_name_color && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "color")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Reset default" : "Lepas warna"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colors.map((item) => {
            const owned = unlocked.has(item.id);
            const equipped = stats.equipped_name_color === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <span className={`max-w-full truncate text-sm font-black ${item.previewClass}`}>
                  {username}
                </span>
                <div className="text-[11px] font-bold text-medium-gray">
                  {isEn ? item.nameEn : item.nameId}
                </div>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped
                      ? isEn
                        ? "Equipped"
                        : "Dipakai"
                      : owned
                        ? isEn
                          ? "Owned"
                          : "Dimiliki"
                        : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Confetti Themes */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Victory Confetti" : "Efek Confetti Kemenangan"}
          </h3>
          {isOwner && stats.equipped_confetti && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "confetti")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Reset default" : "Lepas confetti"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {confettis.map((item) => {
            const owned = unlocked.has(item.id);
            const equipped = stats.equipped_confetti === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <div
                  className={`h-7 w-14 rounded-full border-2 border-charcoal-text ${item.previewClass}`}
                  aria-hidden="true"
                />
                <div className="text-[11px] font-bold text-medium-gray">
                  {isEn ? item.nameEn : item.nameId}
                </div>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped ? (isEn ? "Equipped" : "Dipakai") : owned ? (isEn ? "Owned" : "Dimiliki") : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Special Profile Badges */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Special Badges" : "Badge Gelar Khusus"}
          </h3>
          {isOwner && stats.equipped_badge && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "badge")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Reset default" : "Lepas badge"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((item) => {
            const owned = unlocked.has(item.id);
            const equipped = stats.equipped_badge === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <span className={`rounded-full border border-charcoal-text px-2.5 py-0.5 text-[11px] font-black ${item.previewClass}`}>
                  {isEn ? item.nameEn : item.nameId}
                </span>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped ? (isEn ? "Equipped" : "Dipakai") : owned ? (isEn ? "Owned" : "Dimiliki") : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Victory SFX Themes */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-medium-gray">
            {isEn ? "Victory Sound (SFX)" : "Suara Kemenangan (SFX)"}
          </h3>
          {isOwner && stats.equipped_sfx && (
            <button
              type="button"
              onClick={() => handleAction("unequip", undefined, "sfx")}
              disabled={loadingId !== null}
              className="text-xs font-bold text-medium-gray underline hover:text-charcoal-text cursor-pointer"
            >
              {isEn ? "Reset default" : "Pakai default"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {sfxList.map((item) => {
            const owned = unlocked.has(item.id);
            const equipped = stats.equipped_sfx === item.id;
            const canAfford = points >= item.cost;
            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 text-center transition ${
                  equipped
                    ? "border-charcoal-text bg-lime-accent/15"
                    : "border-warm-gray bg-warm-cream/40"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void previewVictorySfx(item.id)}
                  className={`inline-flex items-center gap-1 rounded-full border border-charcoal-text px-2.5 py-1 text-[11px] font-black transition hover:brightness-95 cursor-pointer ${item.previewClass}`}
                  title={isEn ? "Preview sound" : "Tes suara"}
                >
                  <SpeakerHigh size={13} weight="bold" />
                  <span>{isEn ? "Test" : "Tes"}</span>
                </button>
                <div className="text-[11px] font-bold text-medium-gray">
                  {isEn ? item.nameEn : item.nameId}
                </div>
                {isOwner ? (
                  equipped ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-charcoal-text px-2.5 py-1 text-[11px] font-bold text-lime-accent">
                      <Check size={12} weight="bold" />
                      {isEn ? "Equipped" : "Dipakai"}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAction("equip", item)}
                      disabled={loadingId !== null}
                      className="w-full rounded-full border border-charcoal-text bg-pure-white py-1 text-[11px] font-extrabold transition hover:bg-light-beige cursor-pointer disabled:opacity-50"
                    >
                      {loadingId === item.id ? "..." : isEn ? "Equip" : "Pakai"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction("buy", item)}
                      disabled={loadingId !== null || !canAfford}
                      className={`w-full rounded-full border py-1 text-[11px] font-extrabold transition ${
                        canAfford
                          ? "border-charcoal-text bg-lime-accent text-charcoal-text hover:bg-lime-deep cursor-pointer"
                          : "border-warm-gray bg-light-beige text-medium-gray cursor-not-allowed"
                      }`}
                    >
                      {loadingId === item.id ? "..." : `${item.cost} pts`}
                    </button>
                  )
                ) : (
                  <span className="text-[11px] font-semibold text-medium-gray">
                    {equipped ? (isEn ? "Equipped" : "Dipakai") : owned ? (isEn ? "Owned" : "Dimiliki") : `${item.cost} pts`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
