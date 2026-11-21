export default function Loading() {
  return (
    <main className="dot-bg flex min-h-screen items-center justify-center bg-warm-cream p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border-2 border-charcoal-text border-b-4 bg-pure-white p-8 text-center text-charcoal-text">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-charcoal-text border-t-transparent" />
        <p className="text-xs font-extrabold text-medium-gray">Memuat...</p>
      </div>
    </main>
  );
}
