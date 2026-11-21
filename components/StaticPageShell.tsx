import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import LanguageToggle from "@/components/LanguageToggle";

interface StaticPageShellProps {
  children: React.ReactNode;
  backLabel?: string;
  showLanguageToggle?: boolean;
  maxWidthClass?: string;
}

export default function StaticPageShell({
  children,
  backLabel = "Beranda",
  showLanguageToggle = true,
  maxWidthClass = "max-w-[780px]",
}: StaticPageShellProps) {
  return (
    <main className="dot-bg flex min-h-screen flex-col items-center bg-warm-cream px-4 pb-20 sm:px-6">
      <header
        className={`mx-auto flex w-full ${maxWidthClass} items-center justify-between gap-3 py-4 sm:py-5`}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-4 py-1.5 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>{backLabel}</span>
        </Link>

        {showLanguageToggle && <LanguageToggle />}
      </header>

      <div className={`mx-auto flex w-full ${maxWidthClass} flex-col gap-6 pt-2`}>
        {children}
      </div>
    </main>
  );
}
