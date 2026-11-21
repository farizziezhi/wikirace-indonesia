import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Calendar,
  Clock,
  User,
  Tag,
  ArrowLeft,
  ArrowRight,
  GameController,
} from "@phosphor-icons/react/dist/ssr";
import {
  getArticleBySlug,
  getArticleSlugs,
  getAllArticles,
} from "@/lib/blog-data";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getArticleSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return {};

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://wikiraceid.web.id";

  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: `/blog/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description: article.summary,
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: [article.author],
      url: `${siteUrl}/blog/${article.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.summary,
    },
  };
}

export default async function BlogArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const isEn = article.language === "en";
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://wikiraceid.web.id";

  const allArticles = getAllArticles();
  const otherArticles = allArticles
    .filter((a) => a.slug !== slug && (a.language || "id") === (article.language || "id"))
    .slice(0, 3);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    author: {
      "@type": article.author.includes("Tim") ? "Organization" : "Person",
      name: article.author,
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "WikiRace Indonesia",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/icon.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/blog/${article.slug}`,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Beranda",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${siteUrl}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: `${siteUrl}/blog/${article.slug}`,
      },
    ],
  };

  return (
    <main className="dot-bg flex min-h-screen flex-col items-center bg-warm-cream px-4 pb-20 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Top Breadcrumb Bar */}
      <header className="mx-auto flex w-full max-w-[760px] flex-wrap items-center gap-2 py-4 sm:py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>{isEn ? "Home" : "Beranda"}</span>
        </Link>
        <Link
          href={`/blog${isEn ? "?lang=en" : ""}`}
          className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <span>Blog</span>
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6 pt-2">
        {/* Article Card */}
        <article className="flex flex-col gap-6 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-charcoal-text sm:p-10">
          <div className="border-b border-warm-gray pb-5">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-charcoal-text bg-lime-accent px-3 py-0.5 text-xs font-extrabold text-charcoal-text">
                <Tag size={12} weight="bold" />
                <span>{article.category}</span>
              </span>
            </div>

            <h1 className="mb-3 text-2xl font-black leading-tight tracking-tight text-charcoal-text sm:text-3xl">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-medium-gray">
              <span className="inline-flex items-center gap-1.5">
                <User size={13} />
                {article.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={13} />
                {new Date(article.publishedAt).toLocaleDateString(
                  isEn ? "en-US" : "id-ID",
                  { day: "numeric", month: "long", year: "numeric" },
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} />
                {article.readingTime}
              </span>
            </div>
          </div>

          <div
            className="blog-article text-sm leading-relaxed text-charcoal-text sm:text-base"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          <div className="mt-2 flex items-center gap-3 rounded-xl border border-warm-gray bg-warm-cream/70 p-4">
            <div className="shrink-0 rounded-xl border border-charcoal-text bg-lime-accent p-2.5 text-charcoal-text">
              <User size={18} weight="bold" />
            </div>
            <div>
              <p className="text-xs font-black text-charcoal-text">{article.author}</p>
              <p className="mt-0.5 text-xs text-medium-gray">
                {isEn
                  ? "The Indonesian Wikipedia speedrun platform."
                  : "Platform balapan Wikipedia online berbahasa Indonesia."}
              </p>
            </div>
          </div>
        </article>

        {/* CTA Banner */}
        <section className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-5 sm:flex-row">
          <div className="flex items-center gap-3 text-charcoal-text">
            <div className="shrink-0 rounded-xl border border-charcoal-text bg-lime-accent p-2.5">
              <GameController size={22} weight="bold" />
            </div>
            <p className="text-sm font-extrabold">
              {isEn
                ? "Ready to test these strategies? Play WikiRace now."
                : "Siap mencoba strategi ini? Main WikiRace sekarang."}
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-full border-2 border-charcoal-text border-b-3 bg-lime-accent px-5 py-2 text-xs font-black text-charcoal-text transition hover:bg-lime-deep"
          >
            {isEn ? "Play Now" : "Main Sekarang"}
          </Link>
        </section>

        {/* Read Next */}
        {otherArticles.length > 0 && (
          <section className="flex flex-col gap-3 pt-2">
            <h2 className="flex items-center gap-2 text-base font-black text-charcoal-text">
              <ArrowRight size={16} weight="bold" />
              <span>{isEn ? "Read Next" : "Baca Juga"}</span>
            </h2>
            <div className="flex flex-col gap-3">
              {otherArticles.map((other) => (
                <Link
                  key={other.slug}
                  href={`/blog/${other.slug}`}
                  className="group flex flex-col gap-1.5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-4 text-charcoal-text transition hover:bg-warm-cream/40"
                >
                  <span className="w-fit rounded-full bg-light-beige px-2.5 py-0.5 text-xs font-bold text-charcoal-text">
                    {other.category}
                  </span>
                  <h3 className="text-sm font-black text-charcoal-text group-hover:underline">
                    {other.title}
                  </h3>
                  <p className="line-clamp-1 text-xs text-medium-gray">{other.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
