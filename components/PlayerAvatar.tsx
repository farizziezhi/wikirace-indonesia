"use client";

import { getFrameClass } from "@/lib/cosmetics";

interface PlayerAvatarProps {
  username: string;
  avatarId?: string | null;
  frameId?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  fallbackBgClass?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[11px]",
  sm: "h-7 w-7 text-xs",
  md: "h-10 w-10 text-xs",
  lg: "h-20 w-20 text-2xl",
} as const;

export function renderCuteAvatarArt(avatarId: string) {
  switch (avatarId) {
    case "avatar_wikibot":
      return (
        <>
          <rect width="48" height="48" fill="#E4F3FA" />
          <rect x="10" y="12" width="28" height="26" rx="8" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.8" />
          <rect x="11" y="17" width="26" height="6" fill="#D2FF00" stroke="#282C20" strokeWidth="2.2" />
          <circle cx="19" cy="28" r="2.3" fill="#282C20" />
          <circle cx="29" cy="28" r="2.3" fill="#282C20" />
          <circle cx="15.5" cy="30.5" r="2" fill="#FF9AA2" opacity="0.7" />
          <circle cx="32.5" cy="30.5" r="2" fill="#FF9AA2" opacity="0.7" />
          <path d="M22 31.5 Q24 34 26 31.5" stroke="#282C20" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case "avatar_bunny":
      return (
        <>
          <rect width="48" height="48" fill="#FCE7F3" />
          <ellipse cx="18" cy="13" rx="4.5" ry="9" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.6" />
          <ellipse cx="18" cy="13" rx="2" ry="5.5" fill="#F9A8D4" />
          <ellipse cx="30" cy="13" rx="4.5" ry="9" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.6" />
          <ellipse cx="30" cy="13" rx="2" ry="5.5" fill="#F9A8D4" />
          <circle cx="24" cy="28" r="12" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.8" />
          <circle cx="19" cy="27" r="2.2" fill="#282C20" />
          <circle cx="29" cy="27" r="2.2" fill="#282C20" />
          <ellipse cx="15.5" cy="30" rx="2.5" ry="1.6" fill="#F9A8D4" />
          <ellipse cx="32.5" cy="30" rx="2.5" ry="1.6" fill="#F9A8D4" />
          <path d="M22 30.5 Q24 32.5 26 30.5" stroke="#282C20" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "avatar_sprout":
      return (
        <>
          <rect width="48" height="48" fill="#ECFCCB" />
          <path d="M24 16 V9" stroke="#282C20" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 11 C24 6 32 6 31 11 C30 14 24 13 24 11 Z" fill="#84CC16" stroke="#282C20" strokeWidth="2.2" />
          <path d="M24 12 C24 7 16 7 17 12 C18 15 24 14 24 12 Z" fill="#A3E635" stroke="#282C20" strokeWidth="2.2" />
          <circle cx="24" cy="28" r="12.5" fill="#FEF9C3" stroke="#282C20" strokeWidth="2.8" />
          <circle cx="19" cy="27" r="2.2" fill="#282C20" />
          <circle cx="29" cy="27" r="2.2" fill="#282C20" />
          <circle cx="15.5" cy="30" r="2.2" fill="#FCA5A5" opacity="0.7" />
          <circle cx="32.5" cy="30" r="2.2" fill="#FCA5A5" opacity="0.7" />
          <path d="M21.5 31 Q24 33.5 26.5 31" stroke="#282C20" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case "avatar_owl":
      return (
        <>
          <rect width="48" height="48" fill="#FEF3C7" />
          <circle cx="24" cy="27" r="13" fill="#B45309" stroke="#282C20" strokeWidth="2.8" />
          <path d="M13 17 L17 20 L14 22 Z" fill="#92400E" stroke="#282C20" strokeWidth="2" />
          <path d="M35 17 L31 20 L34 22 Z" fill="#92400E" stroke="#282C20" strokeWidth="2" />
          <circle cx="18.5" cy="26" r="5" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.4" />
          <circle cx="29.5" cy="26" r="5" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.4" />
          <line x1="23.5" y1="26" x2="24.5" y2="26" stroke="#282C20" strokeWidth="2.4" />
          <circle cx="18.5" cy="26" r="2" fill="#282C20" />
          <circle cx="29.5" cy="26" r="2" fill="#282C20" />
          <path d="M22 30.5 L26 30.5 L24 34 Z" fill="#F59E0B" stroke="#282C20" strokeWidth="2" />
        </>
      );
    case "avatar_cat":
      return (
        <>
          <rect width="48" height="48" fill="#FFEDD5" />
          <path d="M12 24 L13 12 L22 18 Z" fill="#FB923C" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M36 24 L35 12 L26 18 Z" fill="#FB923C" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="12.5" fill="#FDBA74" stroke="#282C20" strokeWidth="2.8" />
          <rect x="13" y="18" width="10" height="5" rx="2.5" fill="#D2FF00" stroke="#282C20" strokeWidth="2" />
          <rect x="25" y="18" width="10" height="5" rx="2.5" fill="#D2FF00" stroke="#282C20" strokeWidth="2" />
          <circle cx="18.5" cy="27.5" r="2.2" fill="#282C20" />
          <circle cx="29.5" cy="27.5" r="2.2" fill="#282C20" />
          <path d="M21 31.5 Q22.5 33 24 31.5 Q25.5 33 27 31.5" stroke="#282C20" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "avatar_panda":
      return (
        <>
          <rect width="48" height="48" fill="#DCFCE7" />
          <circle cx="14" cy="16" r="5" fill="#282C20" />
          <circle cx="34" cy="16" r="5" fill="#282C20" />
          <circle cx="24" cy="27" r="12.5" fill="#FFFFFF" stroke="#282C20" strokeWidth="2.8" />
          <ellipse cx="18.5" cy="26.5" rx="3.8" ry="4.5" fill="#282C20" />
          <ellipse cx="29.5" cy="26.5" rx="3.8" ry="4.5" fill="#282C20" />
          <circle cx="19" cy="26" r="1.5" fill="#FFFFFF" />
          <circle cx="29" cy="26" r="1.5" fill="#FFFFFF" />
          <circle cx="15" cy="31" r="2" fill="#F9A8D4" />
          <circle cx="33" cy="31" r="2" fill="#F9A8D4" />
          <ellipse cx="24" cy="30" rx="2" ry="1.4" fill="#282C20" />
        </>
      );
    case "avatar_fox":
      return (
        <>
          <rect width="48" height="48" fill="#FEF2F2" />
          <path d="M11 23 L13 11 L22 17 Z" fill="#EA580C" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M37 23 L35 11 L26 17 Z" fill="#EA580C" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="12.5" fill="#F97316" stroke="#282C20" strokeWidth="2.8" />
          <path d="M13 28 Q18 38 24 38 Q30 38 35 28 Q30 27 24 31 Q18 27 13 28 Z" fill="#FFFBEB" />
          <circle cx="18.5" cy="26" r="2.2" fill="#282C20" />
          <circle cx="29.5" cy="26" r="2.2" fill="#282C20" />
          <circle cx="24" cy="31" r="2" fill="#282C20" />
        </>
      );
    case "avatar_penguin":
      return (
        <>
          <rect width="48" height="48" fill="#E0F2FE" />
          <circle cx="24" cy="28" r="12.5" fill="#1E293B" stroke="#282C20" strokeWidth="2.8" />
          <ellipse cx="24" cy="29.5" rx="9" ry="8.5" fill="#FFFFFF" />
          <path d="M13 20 Q24 12 35 20 Z" fill="#FF6B00" stroke="#282C20" strokeWidth="2.4" />
          <circle cx="24" cy="12" r="3" fill="#D2FF00" stroke="#282C20" strokeWidth="2" />
          <circle cx="19" cy="27" r="2.1" fill="#282C20" />
          <circle cx="29" cy="27" r="2.1" fill="#282C20" />
          <path d="M21.5 30 L26.5 30 L24 33 Z" fill="#F59E0B" stroke="#282C20" strokeWidth="1.8" />
        </>
      );
    case "avatar_shiba":
      return (
        <>
          <rect width="48" height="48" fill="#FEF9C3" />
          <path d="M12 23 L14 11 L22 17 Z" fill="#D97706" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M36 23 L34 11 L26 17 Z" fill="#D97706" stroke="#282C20" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="12.5" fill="#F59E0B" stroke="#282C20" strokeWidth="2.8" />
          <ellipse cx="24" cy="31.5" rx="8.5" ry="6.5" fill="#FFFBEB" />
          <circle cx="19.5" cy="22.5" r="1.6" fill="#FFFBEB" />
          <circle cx="28.5" cy="22.5" r="1.6" fill="#FFFBEB" />
          <circle cx="19" cy="26.5" r="2.2" fill="#282C20" />
          <circle cx="29" cy="26.5" r="2.2" fill="#282C20" />
          <ellipse cx="24" cy="30" rx="2" ry="1.5" fill="#282C20" />
          <path d="M22 33 Q24 35 26 33" stroke="#282C20" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case "avatar_frog":
      return (
        <>
          <rect width="48" height="48" fill="#D9F99D" />
          <path d="M18 16 L20 10 L24 13 L28 10 L30 16 Z" fill="#FACC15" stroke="#282C20" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="16.5" cy="20" r="5" fill="#65A30D" stroke="#282C20" strokeWidth="2.6" />
          <circle cx="31.5" cy="20" r="5" fill="#65A30D" stroke="#282C20" strokeWidth="2.6" />
          <ellipse cx="24" cy="29" rx="13" ry="10.5" fill="#84CC16" stroke="#282C20" strokeWidth="2.8" />
          <circle cx="16.5" cy="20" r="2.2" fill="#282C20" />
          <circle cx="31.5" cy="20" r="2.2" fill="#282C20" />
          <circle cx="15" cy="29" r="2.3" fill="#FCA5A5" opacity="0.8" />
          <circle cx="33" cy="29" r="2.3" fill="#FCA5A5" opacity="0.8" />
          <path d="M18 30 Q24 34 30 30" stroke="#282C20" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case "avatar_capybara":
      return (
        <>
          <rect width="48" height="48" fill="#E7E5E4" />
          <circle cx="24" cy="12.5" r="3.8" fill="#FB923C" stroke="#282C20" strokeWidth="2.2" />
          <path d="M24 9 Q26 7 28 8.5" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14.5" cy="19" r="3.5" fill="#78350F" stroke="#282C20" strokeWidth="2.4" />
          <circle cx="33.5" cy="19" r="3.5" fill="#78350F" stroke="#282C20" strokeWidth="2.4" />
          <rect x="11.5" y="16" width="25" height="22" rx="11" fill="#A16207" stroke="#282C20" strokeWidth="2.8" />
          <rect x="18" y="25" width="12" height="9" rx="4.5" fill="#78350F" />
          <line x1="15.5" y1="23.5" x2="19.5" y2="23.5" stroke="#282C20" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="28.5" y1="23.5" x2="32.5" y2="23.5" stroke="#282C20" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="28" r="1.2" fill="#282C20" />
          <circle cx="26" cy="28" r="1.2" fill="#282C20" />
        </>
      );
    case "avatar_duck":
      return (
        <>
          <rect width="48" height="48" fill="#DBEAFE" />
          <circle cx="24" cy="28" r="12" fill="#FDE047" stroke="#282C20" strokeWidth="2.8" />
          <path d="M12 22 C12 13 36 13 36 22 Z" fill="#D2FF00" stroke="#282C20" strokeWidth="2.6" />
          <rect x="18" y="15" width="12" height="4" rx="2" fill="#282C20" />
          <circle cx="18.5" cy="27" r="2.2" fill="#282C20" />
          <circle cx="29.5" cy="27" r="2.2" fill="#282C20" />
          <ellipse cx="24" cy="31.5" rx="5.5" ry="3" fill="#FB923C" stroke="#282C20" strokeWidth="2.2" />
        </>
      );
    case "avatar_axolotl":
      return (
        <>
          <rect width="48" height="48" fill="#FCE7F3" />
          <path d="M11 21 L5 17 M10 26 L4 26 M11 31 L5 35" stroke="#F43F5E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M37 21 L43 17 M38 26 L44 26 M37 31 L43 35" stroke="#F43F5E" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="24" cy="27" rx="12.5" ry="11" fill="#FBCFE8" stroke="#282C20" strokeWidth="2.8" />
          <circle cx="18.5" cy="26" r="2.2" fill="#282C20" />
          <circle cx="29.5" cy="26" r="2.2" fill="#282C20" />
          <circle cx="15" cy="29.5" r="2.2" fill="#F472B6" opacity="0.7" />
          <circle cx="33" cy="29.5" r="2.2" fill="#F472B6" opacity="0.7" />
          <path d="M21.5 30 Q24 32.5 26.5 30" stroke="#282C20" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case "avatar_redpanda":
      return (
        <>
          <rect width="48" height="48" fill="#FEF3C7" />
          <circle cx="13.5" cy="16.5" r="5" fill="#FFFBEB" stroke="#282C20" strokeWidth="2.5" />
          <circle cx="34.5" cy="16.5" r="5" fill="#FFFBEB" stroke="#282C20" strokeWidth="2.5" />
          <circle cx="24" cy="27" r="12.5" fill="#C2410C" stroke="#282C20" strokeWidth="2.8" />
          <ellipse cx="17" cy="29" rx="4.5" ry="4" fill="#FFFBEB" />
          <ellipse cx="31" cy="29" rx="4.5" ry="4" fill="#FFFBEB" />
          <ellipse cx="24" cy="31.5" rx="5.5" ry="4.5" fill="#FFFBEB" />
          <circle cx="19" cy="26" r="2.2" fill="#282C20" />
          <circle cx="29" cy="26" r="2.2" fill="#282C20" />
          <circle cx="24" cy="30.5" r="2" fill="#282C20" />
        </>
      );
    case "avatar_astronaut":
      return (
        <>
          <rect width="48" height="48" fill="#1E1B4B" />
          <circle cx="10" cy="11" r="1.2" fill="#D2FF00" />
          <circle cx="39" cy="14" r="1.5" fill="#FFFFFF" />
          <circle cx="24" cy="27" r="13.5" fill="#F8FAFC" stroke="#282C20" strokeWidth="2.8" />
          <rect x="13.5" y="19" width="21" height="14" rx="7" fill="#0F172A" stroke="#282C20" strokeWidth="2.4" />
          <path d="M17 23 Q20 21 23 23" stroke="#D2FF00" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="29" cy="25" r="1.8" fill="#D2FF00" />
        </>
      );
    case "avatar_dragon":
      return (
        <>
          <rect width="48" height="48" fill="#ECFDF5" />
          <path d="M14 17 L12 9 L19 14 Z" fill="#FACC15" stroke="#282C20" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M34 17 L36 9 L29 14 Z" fill="#FACC15" stroke="#282C20" strokeWidth="2.3" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="12.5" fill="#10B981" stroke="#282C20" strokeWidth="2.8" />
          <circle cx="18.5" cy="25.5" r="2.3" fill="#282C20" />
          <circle cx="29.5" cy="25.5" r="2.3" fill="#282C20" />
          <rect x="17" y="29" width="14" height="6.5" rx="3.2" fill="#A7F3D0" stroke="#282C20" strokeWidth="2" />
          <circle cx="21.5" cy="32" r="1.2" fill="#282C20" />
          <circle cx="26.5" cy="32" r="1.2" fill="#282C20" />
        </>
      );
    default:
      return null;
  }
}

export function renderCuteAvatarSvg(avatarId: string) {
  const art = renderCuteAvatarArt(avatarId);
  if (!art) return null;
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
      {art}
    </svg>
  );
}

export default function PlayerAvatar({
  username,
  avatarId,
  frameId,
  size = "sm",
  fallbackBgClass = "bg-warm-cream text-charcoal-text",
}: PlayerAvatarProps) {
  const effectiveAvatarId =
    avatarId === "initials" ? null : avatarId || "avatar_wikibot";
  const svg = effectiveAvatarId ? renderCuteAvatarSvg(effectiveAvatarId) : null;
  const frameClass = getFrameClass(frameId);
  const initials = username.slice(0, size === "lg" ? 2 : 1).toUpperCase();

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-charcoal-text font-black uppercase ${SIZE_MAP[size]} ${
        svg ? "bg-pure-white" : fallbackBgClass
      } ${frameClass}`}
      style={
        !svg && size === "lg"
          ? { background: `hsl(${(username.length * 37) % 360}, 65%, 72%)` }
          : undefined
      }
      aria-hidden="true"
    >
      {svg ?? initials}
    </span>
  );
}
