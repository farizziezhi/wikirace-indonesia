export type CosmeticKind = "avatar" | "frame" | "color" | "confetti" | "badge" | "sfx";

export interface CosmeticItem {
  id: string;
  kind: CosmeticKind;
  nameId: string;
  nameEn: string;
  cost: number;
  previewClass: string;
}

export const COSMETICS: CosmeticItem[] = [
  // ===== 16 Cute Character Avatars =====
  {
    id: "avatar_wikibot",
    kind: "avatar",
    nameId: "WikiBot Pelari",
    nameEn: "WikiBot Runner",
    cost: 0,
    previewClass: "",
  },
  {
    id: "avatar_bunny",
    kind: "avatar",
    nameId: "Kelinci Cepat",
    nameEn: "Hopper Bunny",
    cost: 0,
    previewClass: "",
  },
  {
    id: "avatar_sprout",
    kind: "avatar",
    nameId: "Tunas Bibit",
    nameEn: "Little Sprout",
    cost: 0,
    previewClass: "",
  },
  {
    id: "avatar_owl",
    kind: "avatar",
    nameId: "Burung Hantu",
    nameEn: "Wiki Owl",
    cost: 150,
    previewClass: "",
  },
  {
    id: "avatar_cat",
    kind: "avatar",
    nameId: "Kucing Ngebut",
    nameEn: "Turbo Cat",
    cost: 180,
    previewClass: "",
  },
  {
    id: "avatar_panda",
    kind: "avatar",
    nameId: "Panda Santai",
    nameEn: "Chill Panda",
    cost: 200,
    previewClass: "",
  },
  {
    id: "avatar_fox",
    kind: "avatar",
    nameId: "Rubah Penjelajah",
    nameEn: "Explorer Fox",
    cost: 250,
    previewClass: "",
  },
  {
    id: "avatar_penguin",
    kind: "avatar",
    nameId: "Penguin Seluncur",
    nameEn: "Slide Penguin",
    cost: 280,
    previewClass: "",
  },
  {
    id: "avatar_shiba",
    kind: "avatar",
    nameId: "Anjing Shiba",
    nameEn: "Speedy Shiba",
    cost: 320,
    previewClass: "",
  },
  {
    id: "avatar_frog",
    kind: "avatar",
    nameId: "Katak Mahkota",
    nameEn: "King Frog",
    cost: 350,
    previewClass: "",
  },
  {
    id: "avatar_capybara",
    kind: "avatar",
    nameId: "Kapibara Tenang",
    nameEn: "Zen Capybara",
    cost: 400,
    previewClass: "",
  },
  {
    id: "avatar_duck",
    kind: "avatar",
    nameId: "Bebek Balap",
    nameEn: "Racer Duck",
    cost: 450,
    previewClass: "",
  },
  {
    id: "avatar_axolotl",
    kind: "avatar",
    nameId: "Axolotl Pink",
    nameEn: "Pink Axolotl",
    cost: 500,
    previewClass: "",
  },
  {
    id: "avatar_redpanda",
    kind: "avatar",
    nameId: "Panda Merah",
    nameEn: "Red Panda",
    cost: 550,
    previewClass: "",
  },
  {
    id: "avatar_astronaut",
    kind: "avatar",
    nameId: "Astronot Kosmik",
    nameEn: "Cosmic Runner",
    cost: 650,
    previewClass: "",
  },
  {
    id: "avatar_dragon",
    kind: "avatar",
    nameId: "Naga Kecil",
    nameEn: "Mini Dragon",
    cost: 800,
    previewClass: "",
  },

  // ===== Avatar Frames =====
  {
    id: "frame_lime",
    kind: "frame",
    nameId: "Lingkar Lime",
    nameEn: "Neon Lime",
    cost: 150,
    previewClass: "ring-2 ring-lime-accent ring-offset-2 ring-offset-pure-white",
  },
  {
    id: "frame_gold",
    kind: "frame",
    nameId: "Emas Juara",
    nameEn: "Champion Gold",
    cost: 300,
    previewClass: "ring-2 ring-amber-400 ring-offset-2 ring-offset-pure-white",
  },
  {
    id: "frame_ember",
    kind: "frame",
    nameId: "Turbo Oranye",
    nameEn: "Turbo Ember",
    cost: 450,
    previewClass: "ring-2 ring-burnt-orange ring-offset-2 ring-offset-pure-white",
  },
  {
    id: "frame_midnight",
    kind: "frame",
    nameId: "Tinta Malam",
    nameEn: "Midnight Ink",
    cost: 600,
    previewClass: "ring-3 ring-charcoal-deep ring-offset-2 ring-offset-lime-accent",
  },

  // ===== Name Colors =====
  {
    id: "color_emerald",
    kind: "color",
    nameId: "Hijau Rimba",
    nameEn: "Forest Green",
    cost: 150,
    previewClass: "text-[#1F7A3E]",
  },
  {
    id: "color_cobalt",
    kind: "color",
    nameId: "Biru Wiki",
    nameEn: "Wiki Blue",
    cost: 200,
    previewClass: "text-[#2B5AC2]",
  },
  {
    id: "color_amber",
    kind: "color",
    nameId: "Oranye Balap",
    nameEn: "Racing Orange",
    cost: 350,
    previewClass: "text-[#D95300]",
  },
  {
    id: "color_violet",
    kind: "color",
    nameId: "Ungu Royal",
    nameEn: "Royal Violet",
    cost: 500,
    previewClass: "text-[#6D28D9]",
  },

  // ===== Custom Confetti Themes =====
  {
    id: "confetti_gold",
    kind: "confetti",
    nameId: "Emas Juara",
    nameEn: "Champion Gold",
    cost: 250,
    previewClass: "bg-amber-400",
  },
  {
    id: "confetti_cyber",
    kind: "confetti",
    nameId: "Neon Siber",
    nameEn: "Cyber Neon",
    cost: 350,
    previewClass: "bg-cyan-400",
  },
  {
    id: "confetti_cherry",
    kind: "confetti",
    nameId: "Sakura Pink",
    nameEn: "Sakura Bloom",
    cost: 400,
    previewClass: "bg-pink-400",
  },
  {
    id: "confetti_rainbow",
    kind: "confetti",
    nameId: "Pelangi Wiki",
    nameEn: "Wiki Prism",
    cost: 600,
    previewClass: "bg-gradient-to-r from-lime-accent via-sky-400 to-burnt-orange",
  },

  // ===== Special Profile Badges =====
  {
    id: "badge_speedster",
    kind: "badge",
    nameId: "Kilat Wiki",
    nameEn: "Wiki Flash",
    cost: 200,
    previewClass: "bg-lime-accent text-charcoal-text",
  },
  {
    id: "badge_scholar",
    kind: "badge",
    nameId: "Cendekiawan",
    nameEn: "Scholar",
    cost: 300,
    previewClass: "bg-sky-100 text-[#1D4ED8]",
  },
  {
    id: "badge_flame",
    kind: "badge",
    nameId: "Api Streak",
    nameEn: "Streak Blaze",
    cost: 450,
    previewClass: "bg-burnt-orange text-pure-white",
  },
  {
    id: "badge_crown",
    kind: "badge",
    nameId: "Sultan Wiki",
    nameEn: "Wiki Sovereign",
    cost: 750,
    previewClass: "bg-charcoal-text text-lime-accent",
  },

  // ===== Victory SFX Themes =====
  {
    id: "sfx_chiptune",
    kind: "sfx",
    nameId: "8-Bit Arkade",
    nameEn: "8-Bit Arcade",
    cost: 250,
    previewClass: "bg-lime-accent text-charcoal-text",
  },
  {
    id: "sfx_cyber",
    kind: "sfx",
    nameId: "Cyber Synth",
    nameEn: "Cyber Synth",
    cost: 350,
    previewClass: "bg-cyan-100 text-[#0E7490]",
  },
  {
    id: "sfx_gamelan",
    kind: "sfx",
    nameId: "Gong Nusantara",
    nameEn: "Nusantara Gong",
    cost: 500,
    previewClass: "bg-amber-100 text-[#B45309]",
  },
  {
    id: "sfx_brass",
    kind: "sfx",
    nameId: "Royal Brass",
    nameEn: "Royal Brass",
    cost: 700,
    previewClass: "bg-charcoal-text text-lime-accent",
  },
];

const COSMETIC_MAP = new Map(COSMETICS.map((item) => [item.id, item]));

export function getCosmeticById(id: string | undefined | null): CosmeticItem | undefined {
  if (!id) return undefined;
  return COSMETIC_MAP.get(id);
}

export function getFrameClass(frameId: string | undefined | null): string {
  const item = getCosmeticById(frameId);
  return item?.kind === "frame" ? item.previewClass : "";
}

export function getNameColorClass(colorId: string | undefined | null): string {
  const item = getCosmeticById(colorId);
  return item?.kind === "color" ? item.previewClass : "";
}

export function getConfettiColors(confettiId: string | undefined | null): string[] {
  switch (confettiId) {
    case "confetti_gold":
      return ["#FACC15", "#F59E0B", "#FEF08A", "#282C20", "#FFFFFF"];
    case "confetti_cyber":
      return ["#22D3EE", "#D2FF00", "#A855F7", "#0F172A", "#FFFFFF"];
    case "confetti_cherry":
      return ["#F472B6", "#FBCFE8", "#FB7185", "#FFF1F2", "#282C20"];
    case "confetti_rainbow":
      return ["#D2FF00", "#FF6B00", "#38BDF8", "#A855F7", "#F43F5E", "#10B981"];
    default:
      return ["#D2FF00", "#FF6B00", "#B2C73A", "#282C20", "#EBEEE0", "#343A26"];
  }
}

export function getWibDateString(nowMs = Date.now()): string {
  const wibTime = new Date(nowMs + 7 * 60 * 60 * 1000);
  return wibTime.toISOString().split("T")[0];
}
