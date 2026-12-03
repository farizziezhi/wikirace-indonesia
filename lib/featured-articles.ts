import type { BlogArticleSummary } from "./blog-data";

/**
 * Ringkasan 6 artikel pilihan (3 ID + 3 EN) untuk ditampilkan di Beranda
 * tanpa menarik seluruh konten HTML 40 artikel ke bundle client homepage.
 */
export const FEATURED_ARTICLES: BlogArticleSummary[] = [
  {
    slug: "apa-itu-wikirace",
    title: "Apa Itu WikiRace? Panduan Lengkap untuk Pemula",
    summary:
      "Penjelasan lengkap tentang permainan WikiRace — aturan, cara bermain, teori enam derajat pemisahan, dan tips mulai balapan Wikipedia.",
    category: "Panduan",
    author: "Muhammad Farizzi",
    publishedAt: "2026-06-12",
    updatedAt: "2026-06-12",
    readingTime: "5 menit",
    language: "id",
  },
  {
    slug: "5-strategi-menang-wikirace",
    title: "5 Strategi Jitu Menang WikiRace dalam Hitungan Detik",
    summary:
      "Pelajari teknik hub artikel negara, tahun, dan tokoh sejarah untuk memotong jumlah klik dan mengalahkan lawan di mode Ranked.",
    category: "Strategi",
    author: "Tim WikiRace",
    publishedAt: "2026-06-15",
    updatedAt: "2026-06-15",
    readingTime: "6 menit",
    language: "id",
  },
  {
    slug: "sejarah-wikiracing",
    title: "Sejarah WikiRacing: Dari Permainan Kampus ke Esports Digital",
    summary:
      "Bagaimana game berpindah tautan Wikipedia bermula di forum internet dan berkembang menjadi kompetisi speedrun edukatif.",
    category: "Trivia & Edukasi",
    author: "Tim WikiRace",
    publishedAt: "2026-06-18",
    updatedAt: "2026-06-18",
    readingTime: "5 menit",
    language: "id",
  },
  {
    slug: "what-is-wikirace-complete-guide",
    title: "What Is WikiRace? Complete Beginner's Guide",
    summary:
      "Everything you need to know about Wikipedia speedrunning — rules, six degrees of separation, and how to finish your first race fast.",
    category: "Guide",
    author: "Muhammad Farizzi",
    publishedAt: "2026-06-12",
    updatedAt: "2026-06-12",
    readingTime: "5 min read",
    language: "en",
  },
  {
    slug: "5-winning-wikirace-strategies",
    title: "5 Winning WikiRace Strategies to Beat Any Opponent",
    summary:
      "Master country hubs, historical timelines, and broad category bridges to cut clicks and climb the Ranked ELO ladder.",
    category: "Strategy",
    author: "WikiRace Team",
    publishedAt: "2026-06-15",
    updatedAt: "2026-06-15",
    readingTime: "6 min read",
    language: "en",
  },
  {
    slug: "history-of-wikiracing",
    title: "The History of WikiRacing: From Dorm Room Game to Speedrun",
    summary:
      "How navigating blue hyperlinks inside Wikipedia evolved from casual college trivia into a competitive online sport.",
    category: "Trivia & Education",
    author: "WikiRace Team",
    publishedAt: "2026-06-18",
    updatedAt: "2026-06-18",
    readingTime: "5 min read",
    language: "en",
  },
];
