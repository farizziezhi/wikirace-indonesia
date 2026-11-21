import Link from "next/link";
import { Compass, ArrowLeft } from "@phosphor-icons/react/dist/ssr";

export default function NotFound() {
  return (
    <main className="dot-bg flex min-h-screen items-center justify-center bg-warm-cream p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-8 text-center text-charcoal-text">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-charcoal-text bg-lime-accent text-charcoal-text">
          <Compass size={26} weight="bold" />
        </div>

        <div className="font-mono text-4xl font-black text-charcoal-text">404</div>

        <div>
          <h1 className="text-xl font-black text-charcoal-text">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-medium-gray">
            Halaman yang kamu cari tidak ditemukan atau telah dipindahkan.
          </p>
        </div>

        <Link
          href="/"
          className="mt-2 inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-6 py-2.5 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5"
        >
          <ArrowLeft size={15} weight="bold" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    </main>
  );
}
