"use client";

import Link from "next/link";
import type { BlogArticleSummary } from "@/lib/blog-data";
import {
  BookOpen,
  Calendar,
  Clock,
  Tag,
  ArrowRight,
} from "@phosphor-icons/react";
import StaticPageShell from "@/components/StaticPageShell";
import { useUiLanguage } from "@/hooks/useUiLanguage";

const CATEGORY_COLORS: Record<string, string> = {
  Panduan: "bg-lime-accent text-charcoal-text",
  Guide: "bg-lime-accent text-charcoal-text",
  Strategi: "bg-light-beige text-charcoal-text",
  Strategy: "bg-light-beige text-charcoal-text",
  "Trivia & Edukasi": "bg-burnt-orange/15 text-burnt-orange",
  "Trivia & Education": "bg-burnt-orange/15 text-burnt-orange",
  Edukasi: "bg-light-beige text-charcoal-text",
  Education: "bg-light-beige text-charcoal-text",
  Komunitas: "bg-warm-cream text-charcoal-text",
  Community: "bg-warm-cream text-charcoal-text",
};

export default function BlogListClient({
  allArticles,
}: {
  allArticles: BlogArticleSummary[];
}) {
  const { isEn, lang: activeLang, mounted } = useUiLanguage();

  const currentLang = mounted ? activeLang : "id";
  const articles = allArticles.filter((a) => (a.language || "id") === currentLang);
  const categories = [...new Set(articles.map((a) => a.category))];

  return (
    <StaticPageShell
      backLabel={mounted && isEn ? "Home" : "Beranda"}
      maxWidthClass="max-w-[780px]"
    >
      <div className="flex flex-col gap-6">
        {/* Header Card */}
        <section className="rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-charcoal-text">
          <div className="flex items-center gap-3.5">
            <div className="rounded-2xl border-2 border-charcoal-text bg-lime-accent p-3 text-charcoal-text">
              <BookOpen size={26} weight="bold" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Blog</h1>
              <p className="mt-0.5 text-xs font-semibold text-medium-gray">
                {mounted && isEn
                  ? "Tips, strategies, and Wikipedia speedrun trivia."
                  : "Tips, strategi, dan trivia balapan Wikipedia."}
              </p>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-warm-gray pt-4">
              {categories.map((cat) => (
                <span
                  key={cat}
                  className={`inline-flex items-center gap-1.5 rounded-full border border-charcoal-text/30 px-3 py-1 text-xs font-bold ${
                    CATEGORY_COLORS[cat] ?? "bg-light-beige text-charcoal-text"
                  }`}
                >
                  <Tag size={12} weight="bold" />
                  <span>{cat}</span>
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Article Cards */}
        <div className="flex flex-col gap-4">
          {articles.map((article) => (
            <Link
              key={article.slug}
              href={`/blog/${article.slug}`}
              className="group block rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5 text-charcoal-text transition hover:bg-warm-cream/40 sm:p-6"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-medium-gray">
                  <span
                    className={`inline-flex items-center rounded-full border border-charcoal-text/30 px-2.5 py-0.5 text-xs font-bold ${
                      CATEGORY_COLORS[article.category] ?? "bg-light-beige text-charcoal-text"
                    }`}
                  >
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(article.publishedAt).toLocaleDateString(
                      mounted && isEn ? "en-US" : "id-ID",
                      { day: "numeric", month: "long", year: "numeric" },
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} />
                    {article.readingTime}
                  </span>
                </div>

                <h2 className="text-lg font-black leading-snug text-charcoal-text group-hover:underline sm:text-xl">
                  {article.title}
                </h2>

                <p className="line-clamp-2 text-sm leading-relaxed text-medium-gray">
                  {article.summary}
                </p>

                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-extrabold text-charcoal-text">
                  <span>{mounted && isEn ? "Read article" : "Baca artikel"}</span>
                  <ArrowRight
                    size={13}
                    weight="bold"
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-6 py-3 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5"
          >
            <span>{mounted && isEn ? "Play WikiRace Now" : "Main WikiRace Sekarang"}</span>
            <ArrowRight size={15} weight="bold" />
          </Link>
        </div>
      </div>
    </StaticPageShell>
  );
}
