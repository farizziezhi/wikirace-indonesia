import type { Metadata } from "next";
import Link from "next/link";
import { UsersThree, EnvelopeSimple, Globe, Code } from "@phosphor-icons/react/dist/ssr";
import StaticPageShell from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "Tim Pengembang & Kreator | WikiRace Indonesia",
  description:
    "Kenali tim pengembang di balik WikiRace Indonesia. Pelajari visi kami untuk membangun platform permainan edukasi Wikipedia game pertama di Indonesia.",
  alternates: {
    canonical: "/tim",
  },
};

export default function TimPage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wikiraceid.web.id";

  const teamSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "Tim Pengembang WikiRace Indonesia",
    description: "Informasi tentang kreator dan pengembang platform WikiRace Indonesia.",
    url: `${siteUrl}/tim`,
    mainEntity: {
      "@type": "Person",
      name: "Muhammad Farizzi",
      jobTitle: "Full Stack Web Developer & Founder",
      url: "https://www.muhfarizzi.tech",
      sameAs: ["https://github.com/farizziezhi"],
    },
  };

  return (
    <StaticPageShell backLabel="Beranda" showLanguageToggle={false}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(teamSchema) }}
      />

      <section className="flex flex-col gap-6 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-charcoal-text sm:p-8">
        <div className="flex flex-col gap-4 border-b border-warm-gray pb-5 sm:flex-row sm:items-center">
          <div className="w-fit shrink-0 rounded-2xl border-2 border-charcoal-text bg-lime-accent p-3 text-charcoal-text">
            <UsersThree size={28} weight="bold" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              Kreator & Pengembang
            </h1>
            <p className="mt-0.5 text-xs font-bold text-medium-gray">
              Tim di balik WikiRace Indonesia
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-6 text-sm leading-relaxed text-medium-gray sm:text-base">
          <div>
            <h2 className="mb-2 text-lg font-black text-charcoal-text">Tentang Kreator</h2>
            <p className="mb-3">
              Platform <strong className="text-charcoal-text">WikiRace Indonesia</strong> didirikan
              dan dikembangkan secara mandiri oleh{" "}
              <strong className="text-charcoal-text">Muhammad Farizzi</strong>, seorang Full Stack
              Web Developer asal Indonesia.
            </p>
            <p>
              Proyek ini berawal dari kegemaran memainkan Wikipedia Game dan keinginan menghadirkan
              pengalaman serupa yang teroptimasi untuk Bahasa Indonesia. Logika server, database,
              multiplayer realtime, dan antarmuka dikembangkan dari nol agar cepat dan ringan.
            </p>
          </div>

          <div className="h-px w-full bg-warm-gray" />

          <div>
            <h2 className="mb-2 text-lg font-black text-charcoal-text">Misi Pengembangan</h2>
            <p className="mb-3">
              Misi kami sederhana: <strong className="text-charcoal-text">menjadikan belajar menyenangkan</strong>.
              Lewat format balapan tautan di Wikipedia, kami ingin:
            </p>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
              <li>Meningkatkan minat baca dan literasi digital di Indonesia.</li>
              <li>Menghadirkan permainan web edukatif yang gratis dan bebas gangguan.</li>
              <li>Membangun komunitas pemain yang kompetitif, sehat, dan suportif.</li>
            </ul>
          </div>

          <div className="h-px w-full bg-warm-gray" />

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-warm-gray bg-warm-cream/70 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-black uppercase tracking-wider text-charcoal-text">
                Hubungi Kreator
              </span>
              <span className="text-xs text-medium-gray">
                Punya saran, laporan bug, atau ingin berkolaborasi?
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="https://www.muhfarizzi.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-text bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige"
              >
                <Globe size={14} weight="bold" />
                <span>Portfolio</span>
              </a>
              <a
                href="https://github.com/farizziezhi"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-text bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige"
              >
                <Code size={14} weight="bold" />
                <span>GitHub</span>
              </a>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-text bg-lime-accent px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-lime-deep"
              >
                <EnvelopeSimple size={14} weight="bold" />
                <span>Kontak</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </StaticPageShell>
  );
}
