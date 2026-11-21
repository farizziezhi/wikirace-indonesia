"use client";

import { useEffect } from "react";
import Link from "next/link";
import { WarningCircle, ArrowCounterClockwise } from "@phosphor-icons/react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("WikiRace Global Error:", error);
  }, [error]);

  return (
    <main className="dot-bg flex min-h-screen items-center justify-center bg-warm-cream p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-8 text-center text-charcoal-text">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-charcoal-text bg-burnt-orange/15 text-burnt-orange">
          <WarningCircle size={26} weight="bold" />
        </div>

        <div>
          <h1 className="text-xl font-black text-charcoal-text">Terjadi Kesalahan</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-medium-gray">
            Terjadi kendala saat memuat halaman. Silakan coba lagi atau kembali ke beranda.
          </p>
        </div>

        {error.digest && (
          <p className="rounded-lg bg-light-beige px-3 py-1 font-mono text-xs text-medium-gray">
            ID: {error.digest}
          </p>
        )}

        <div className="mt-2 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-5 py-2.5 text-xs font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer"
          >
            <ArrowCounterClockwise size={14} weight="bold" />
            <span>Coba Lagi</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center rounded-full border-2 border-charcoal-text border-b-4 bg-pure-white px-5 py-2.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
