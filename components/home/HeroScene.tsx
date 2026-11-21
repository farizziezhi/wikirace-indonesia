"use client";

import { renderCuteAvatarArt } from "@/components/PlayerAvatar";

/**
 * Full-width scenic horizon illustration for the WikiRace landing hero.
 * Inspired by Hopdown's sky + horizon + textured ground split, adapted to
 * WikiRace's Wikipedia hyperlink speedrun theme (books, globe, A -> B flags,
 * hopping cursor runner, and underground hyperlink nodes).
 */
export function HeroSkyClouds() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Left cloud */}
      <svg
        width="112"
        height="45"
        viewBox="0 0 120 48"
        className="hero-cloud-slow absolute top-24 left-[6%] w-24 opacity-90 sm:top-28 sm:left-[12%] sm:w-28"
        fill="none"
      >
        <path
          d="M24 38h72a12 12 0 0 0 2-23.8A18 18 0 0 0 64 8a16 16 0 0 0-30 5.5A12 12 0 0 0 24 38Z"
          fill="#FFFFFF"
          stroke="#B7D4E3"
          strokeWidth="2.5"
        />
      </svg>

      {/* Right cloud */}
      <svg
        width="112"
        height="45"
        viewBox="0 0 120 48"
        className="hero-cloud-slower absolute top-20 right-[6%] w-20 opacity-90 sm:top-24 sm:right-[12%] sm:w-28"
        fill="none"
      >
        <path
          d="M22 38h74a11 11 0 0 0 1.5-21.9A17 17 0 0 0 66 9a15 15 0 0 0-28 5A12 12 0 0 0 22 38Z"
          fill="#FFFFFF"
          stroke="#B7D4E3"
          strokeWidth="2.5"
        />
      </svg>

      {/* Subtle floating hyperlink bracket accents */}
      <span className="absolute top-36 left-[24%] hidden rounded-md border border-[#B7D4E3] bg-pure-white/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#3366CC]/70 md:inline-block">
        [[A]]
      </span>
      <span className="absolute top-40 right-[22%] hidden rounded-md border border-[#B7D4E3] bg-pure-white/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#3366CC]/70 md:inline-block">
        [[B]]
      </span>
    </div>
  );
}

export function HeroHorizon({ avatarId }: { avatarId?: string | null }) {
  const effectiveAvatarId =
    !avatarId || avatarId === "initials" ? "avatar_wikibot" : avatarId;
  const avatarArt = renderCuteAvatarArt(effectiveAvatarId);

  return (
    <div
      className="pointer-events-none relative w-full overflow-hidden select-none leading-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 128"
        preserveAspectRatio="xMidYMax slice"
        className="block h-[84px] w-full sm:h-[112px]"
        fill="none"
      >
        <defs>
          <clipPath id="hero-runner-head-clip">
            <rect x="4" y="4" width="40" height="40" rx="14" />
          </clipPath>
        </defs>
        {/* Distant soft cream-sage horizon band */}
        <path
          d="M0 78 Q180 56 360 72 T720 68 T1080 74 T1440 64 L1440 128 L0 128 Z"
          fill="#E7EED8"
        />

        {/* Mid rolling hills */}
        <path
          d="M0 94 Q160 66 340 88 T700 80 T1060 90 T1440 76 L1440 128 L0 128 Z"
          fill="#B6D37E"
          stroke="#282C20"
          strokeWidth="2.5"
        />

        {/* Dotted hyperlink arc from Start (A) to Goal (B) */}
        <path
          d="M350 86 Q530 18 720 64 T1090 78"
          stroke="#3366CC"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Left scenery: Book stack + tree */}
        <g transform="translate(150 56)">
          <rect x="0" y="34" width="38" height="10" rx="2" fill="#F4F4ED" stroke="#282C20" strokeWidth="2.5" />
          <rect x="4" y="24" width="34" height="10" rx="2" fill="#D2FF00" stroke="#282C20" strokeWidth="2.5" />
          <rect x="8" y="14" width="28" height="10" rx="2" fill="#FF6B00" stroke="#282C20" strokeWidth="2.5" />
        </g>

        {/* Tree left */}
        <g transform="translate(245 48)">
          <rect x="13" y="34" width="6" height="18" fill="#5A432C" stroke="#282C20" strokeWidth="2" />
          <circle cx="16" cy="24" r="15" fill="#78A83B" stroke="#282C20" strokeWidth="2.5" />
          <circle cx="11" cy="20" r="4" fill="#9BC858" />
        </g>

        {/* Start Flag [A] */}
        <g transform="translate(338 36)">
          <line x1="12" y1="12" x2="12" y2="64" stroke="#282C20" strokeWidth="3" strokeLinecap="round" />
          <rect x="12" y="14" width="34" height="22" rx="4" fill="#F4F4ED" stroke="#282C20" strokeWidth="2.5" />
          <text
            x="29"
            y="29"
            textAnchor="middle"
            fill="#282C20"
            fontSize="12"
            fontWeight="900"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            A
          </text>
        </g>

        {/* Mascot: Hopping & walking Wiki-runner character matching player's equipped avatar */}
        <g className="hero-mascot-patrol">
          <g className="hero-mascot-bounce">
            {/* Ground shadow */}
            <ellipse cx="24" cy="54" rx="14" ry="4" fill="#282C20" opacity="0.22" />
            {/* Little animated walking feet */}
            <rect
              className="hero-mascot-foot-left"
              x="12"
              y="42"
              width="8"
              height="8"
              rx="3.5"
              fill="#282C20"
            />
            <rect
              className="hero-mascot-foot-right"
              x="28"
              y="42"
              width="8"
              height="8"
              rx="3.5"
              fill="#282C20"
            />
            {/* Equipped Cute Avatar Head/Body (native SVG elements inside clip) */}
            <g clipPath="url(#hero-runner-head-clip)">
              <g transform="translate(4 4) scale(0.833333)">
                {avatarArt}
              </g>
            </g>
            {/* Crisp outer outline around character badge */}
            <rect
              x="4"
              y="4"
              width="40"
              height="40"
              rx="14"
              fill="none"
              stroke="#282C20"
              strokeWidth="3"
            />
            {/* Speed lines */}
            <line
              x1="-7"
              y1="20"
              x2="0"
              y2="20"
              stroke="#282C20"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.45"
            />
            <line
              x1="-10"
              y1="28"
              x2="-1"
              y2="28"
              stroke="#282C20"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.3"
            />
          </g>
        </g>

        {/* Center-right mini Wikipedia Globe */}
        <g transform="translate(880 42)">
          <circle cx="24" cy="28" r="21" fill="#F4F4ED" stroke="#282C20" strokeWidth="2.5" />
          <ellipse cx="24" cy="28" rx="10" ry="21" stroke="#282C20" strokeWidth="1.8" opacity="0.45" />
          <line x1="4" y1="28" x2="44" y2="28" stroke="#282C20" strokeWidth="1.8" opacity="0.45" />
          <text
            x="24"
            y="33"
            textAnchor="middle"
            fill="#282C20"
            fontSize="15"
            fontWeight="900"
            fontFamily="Georgia, serif"
          >
            W
          </text>
        </g>

        {/* Target Flag [B] */}
        <g transform="translate(1078 32)">
          <line x1="12" y1="12" x2="12" y2="68" stroke="#282C20" strokeWidth="3" strokeLinecap="round" />
          <rect x="12" y="14" width="36" height="22" rx="4" fill="#D2FF00" stroke="#282C20" strokeWidth="2.5" />
          <text
            x="30"
            y="29"
            textAnchor="middle"
            fill="#282C20"
            fontSize="12"
            fontWeight="900"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            B
          </text>
        </g>

        {/* Right trees */}
        <g transform="translate(1205 46)">
          <rect x="13" y="34" width="6" height="20" fill="#5A432C" stroke="#282C20" strokeWidth="2" />
          <circle cx="16" cy="24" r="15" fill="#FF6B00" stroke="#282C20" strokeWidth="2.5" />
          <circle cx="11" cy="20" r="4" fill="#FFA04D" />
        </g>
        <g transform="translate(1290 54)">
          <rect x="11" y="28" width="5" height="16" fill="#5A432C" stroke="#282C20" strokeWidth="2" />
          <circle cx="13.5" cy="20" r="12" fill="#90BE4B" stroke="#282C20" strokeWidth="2.5" />
        </g>

        {/* Crisp grass strip + dark horizon divider */}
        <rect x="0" y="106" width="1440" height="14" fill="#82B33E" />
        <line x1="0" y1="106" x2="1440" y2="106" stroke="#282C20" strokeWidth="3" />
        <line x1="0" y1="120" x2="1440" y2="120" stroke="#111112" strokeWidth="4" />
      </svg>
    </div>
  );
}

export function HeroGroundDetails() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle buried "wiki link" / pebble accents near the top edge of the dark ground */}
      <svg
        viewBox="0 0 1440 60"
        preserveAspectRatio="xMidYMin slice"
        className="block h-[48px] w-full opacity-55"
        fill="none"
      >
        {/* Subtle link icon buried left */}
        <g transform="translate(360 14)" stroke="#D2FF00" strokeWidth="2" opacity="0.45">
          <rect x="0" y="4" width="16" height="8" rx="4" />
          <rect x="10" y="4" width="16" height="8" rx="4" />
        </g>
        {/* Tiny buried compass/node right */}
        <g transform="translate(1030 12)" stroke="#B2C73A" strokeWidth="2" opacity="0.45">
          <circle cx="10" cy="10" r="7" />
          <circle cx="10" cy="10" r="2" fill="#D2FF00" />
        </g>
        {/* Small buried cursor center-left */}
        <path
          d="M570 14 L570 30 L575 26 L579 33 L582 31 L578 24 L584 24 Z"
          fill="#EBEEE0"
          opacity="0.25"
        />
      </svg>
    </div>
  );
}
