"use client";

import { useState, useEffect } from "react";
import { Heart, Trophy, ChatCircleText } from "@phosphor-icons/react";
import { useUiLanguage } from "@/hooks/useUiLanguage";
import StaticPageShell from "@/components/StaticPageShell";

interface Donator {
  id: number;
  name: string;
  amount: number;
  message: string;
  createdAt: number;
}

export default function DonatorsPage() {
  const { isEn, mounted } = useUiLanguage();
  const [topDonators, setTopDonators] = useState<Donator[]>([]);
  const [recentDonators, setRecentDonators] = useState<Donator[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDonators() {
      try {
        const res = await fetch("/api/donators");
        if (res.ok) {
          const data = await res.json();
          setTopDonators(data.top || []);
          setRecentDonators(data.recent || []);
        }
      } catch (err) {
        console.warn("Gagal mengambil data donatur:", err);
      } finally {
        setLoading(false);
      }
    }
    void fetchDonators();
  }, []);

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString(mounted && isEn ? "en-US" : "id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const gold = topDonators[0] || null;
  const silver = topDonators[1] || null;
  const bronze = topDonators[2] || null;
  const others = topDonators.slice(3);

  return (
    <StaticPageShell backLabel={mounted && isEn ? "Home" : "Beranda"} maxWidthClass="max-w-[780px]">
      {/* Hero Banner */}
      <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-6 text-charcoal-text sm:flex-row sm:items-center sm:p-8">
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-charcoal-text bg-lime-accent text-charcoal-text">
              <Heart size={18} weight="fill" />
            </span>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              {mounted && isEn ? "Sponsors & Supporters" : "Donatur & Pendukung"}
            </h1>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-medium-gray">
            {mounted && isEn
              ? "WikiRace Indonesia runs 100% free with community support. Every contribution helps cover our server and database costs."
              : "WikiRace Indonesia berjalan 100% gratis berkat dukungan komunitas. Setiap donasi membantu biaya server dan database kami."}
          </p>
        </div>

        <a
          href="https://saweria.co/WikiRace"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full shrink-0 flex-col items-center justify-center rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-6 py-3 text-center text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 sm:w-auto"
        >
          <span className="text-sm font-black">
            {mounted && isEn ? "Support via Saweria" : "Dukung via Saweria"}
          </span>
          <span className="text-xs font-semibold text-charcoal-text/75">
            {mounted && isEn ? "Starts at Rp 10,000" : "Mulai Rp 10.000"}
          </span>
        </a>
      </section>

      {/* Top Donators Podium */}
      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base font-black text-charcoal-text">
          <Trophy size={18} weight="bold" />
          <span>{mounted && isEn ? "Top Supporters" : "Donatur Teratas"}</span>
        </h2>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white py-16 text-xs font-semibold text-medium-gray animate-pulse">
            {mounted && isEn ? "Loading supporters..." : "Memuat data donatur..."}
          </div>
        ) : !gold && !silver && !bronze ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-10 text-center">
            <h3 className="text-base font-black text-charcoal-text">
              {mounted && isEn ? "No Supporters Yet" : "Belum Ada Donatur"}
            </h3>
            <p className="max-w-[340px] text-xs leading-relaxed text-medium-gray">
              {mounted && isEn
                ? "Be the first supporter! Click the Saweria button above to appear on the Hall of Fame."
                : "Jadilah pendukung pertama! Klik tombol Saweria di atas untuk tampil di Hall of Fame."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
            {[
              { rank: 1, item: gold, accent: "bg-lime-accent/25 border-charcoal-text" },
              { rank: 2, item: silver, accent: "bg-pure-white border-charcoal-text" },
              { rank: 3, item: bronze, accent: "bg-pure-white border-charcoal-text" },
            ].map(({ rank, item, accent }) =>
              item ? (
                <div
                  key={rank}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border-2 border-b-4 p-5 text-charcoal-text ${accent}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-charcoal-text px-2.5 py-0.5 font-mono text-xs font-black text-lime-accent">
                        #{rank}
                      </span>
                      <span className="text-xs font-semibold text-medium-gray">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-3 truncate text-lg font-black">{item.name}</h3>
                    <span className="mt-1 inline-block rounded-full border border-charcoal-text bg-pure-white px-3 py-0.5 font-mono text-xs font-extrabold">
                      {formatRupiah(item.amount)}
                    </span>
                  </div>
                  {item.message && (
                    <p className="border-t border-warm-gray pt-2.5 text-xs italic leading-relaxed text-medium-gray">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <div
                  key={rank}
                  className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-warm-gray bg-warm-cream/40 p-6 text-center text-xs font-semibold text-medium-gray"
                >
                  #{rank} • {mounted && isEn ? "Vacant" : "Kosong"}
                </div>
              ),
            )}
          </div>
        )}
      </section>

      {/* Recent Donor Messages */}
      {!loading && (others.length > 0 || recentDonators.length > 0) && (
        <section className="overflow-hidden rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white">
          <div className="border-b border-warm-gray px-5 py-4">
            <h2 className="flex items-center gap-2 text-base font-black text-charcoal-text">
              <ChatCircleText size={18} weight="bold" />
              <span>{mounted && isEn ? "Supporter Messages" : "Pesan Pendukung"}</span>
            </h2>
          </div>

          <ul className="max-h-[420px] divide-y divide-warm-gray/70 overflow-y-auto px-5">
            {recentDonators.map((donator) => (
              <li key={donator.id} className="flex flex-col gap-1 py-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-charcoal-text">
                      {donator.name}
                    </span>
                    <span className="rounded-full bg-lime-accent/35 px-2.5 py-0.5 font-mono text-xs font-bold text-charcoal-text">
                      {formatRupiah(donator.amount)}
                    </span>
                  </div>
                  <span className="text-medium-gray">{formatDate(donator.createdAt)}</span>
                </div>
                {donator.message && (
                  <p className="mt-0.5 text-xs leading-relaxed text-medium-gray">
                    &ldquo;{donator.message}&rdquo;
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </StaticPageShell>
  );
}
