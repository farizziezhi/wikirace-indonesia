"use client";

import { useState, Suspense } from "react";
import {
  EnvelopeSimple,
  Bug,
  Lightbulb,
  Handshake,
  WarningCircle,
  PaperPlaneRight,
  CheckCircle,
  Spinner,
} from "@phosphor-icons/react";
import StaticPageShell from "@/components/StaticPageShell";
import { useUiLanguage } from "@/hooks/useUiLanguage";

function ContactContent() {
  const { isEn, mounted } = useUiLanguage();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://wikiraceid.web.id";

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const contactSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: isEn ? "Contact WikiRace Indonesia" : "Hubungi WikiRace Indonesia",
    description: isEn
      ? "Report bugs, give feedback, or submit new feature ideas for WikiRace Indonesia."
      : "Laporkan bug, beri masukan, atau ajukan ide fitur baru untuk WikiRace Indonesia.",
    url: `${siteUrl}/contact`,
    mainEntity: {
      "@type": "Organization",
      name: "WikiRace Indonesia",
      url: siteUrl,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        availableLanguage: ["Indonesian", "English"],
      },
    },
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Gagal mengirim pesan.");
      }

      setStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : (isEn ? "An error occurred." : "Terjadi kesalahan."));
    }
  }

  return (
    <StaticPageShell backLabel={mounted && isEn ? "Home" : "Beranda"}>
      <section className="static-card relative overflow-hidden flex flex-col gap-6">
          {/* JSON-LD */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
          />

          {/* Header */}
          <div className="border-b border-warm-cream/15 pb-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="p-3 bg-lime-accent text-charcoal-text rounded-2xl border-2 border-charcoal-text border-b-4 w-fit shrink-0">
              <EnvelopeSimple size={32} weight="fill" />
            </div>
            <div>
              <h1
                className="font-black text-lime-accent uppercase mb-1"
                style={{
                  fontSize: "clamp(24px, 4.5vw, 32px)",
                  lineHeight: 1.1,
                }}
              >
                {mounted && isEn ? "Contact Us" : "Hubungi Kami"}
              </h1>
              <p className="text-xs text-warm-cream/60 font-mono uppercase tracking-wider">
                Contact Us
              </p>
            </div>
          </div>

          {/* Intro */}
          <div className="text-sm sm:text-base leading-relaxed text-warm-cream/90">
            {mounted && isEn ? (
              <p>
                Have a question, found a bug, or want to share feedback about
                WikiRace Indonesia? We'd love to hear from you.
              </p>
            ) : (
              <p>
                Punya pertanyaan, menemukan bug, atau ingin memberi masukan soal
                WikiRace Indonesia? Kami senang mendengarnya.
              </p>
            )}
          </div>

          {/* What You Can Report */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                icon: <Bug size={18} weight="fill" />,
                title: mounted && isEn ? "Bug or Error" : "Bug atau Error",
                desc: mounted && isEn ? "Include a screenshot and steps to reproduce." : "Sertakan screenshot dan langkah untuk mereproduksi.",
                color: "text-burnt-orange",
                bg: "bg-burnt-orange/15 border-burnt-orange/30",
              },
              {
                icon: <Lightbulb size={18} weight="fill" />,
                title: mounted && isEn ? "Feature Request" : "Saran Fitur",
                desc: mounted && isEn ? "Ideas for new game modes, UI tweaks, or anything else." : "Ide mode permainan baru, perbaikan UI, atau apa pun.",
                color: "text-playdate-yellow",
                bg: "bg-playdate-yellow/15 border-playdate-yellow/30",
              },
              {
                icon: <WarningCircle size={18} weight="fill" />,
                title: mounted && isEn ? "Problematic Content" : "Konten Bermasalah",
                desc: mounted && isEn ? "Problematic Wikipedia articles or platform abuse." : "Artikel Wikipedia bermasalah atau penyalahgunaan platform.",
                color: "text-warm-cream/80",
                bg: "bg-warm-cream/10 border-warm-cream/20",
              },
              {
                icon: <Handshake size={18} weight="fill" />,
                title: mounted && isEn ? "Partnership" : "Kerja Sama",
                desc: mounted && isEn ? "Community collaborations, sponsorship, or publication." : "Kolaborasi komunitas, sponsorship, atau publikasi.",
                color: "text-lime-accent",
                bg: "bg-lime-accent/15 border-lime-accent/30",
              },
            ].map((item) => (
              <div
                key={item.title}
                className={`p-3 rounded-lg border ${item.bg} flex items-start gap-2.5`}
              >
                <span className={`${item.color} shrink-0 mt-0.5`}>
                  {item.icon}
                </span>
                <div>
                  <h3
                    className={`font-black text-xs uppercase ${item.color} mb-0.5`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs text-warm-cream/70 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Contact Form */}
          <div className="border-t border-warm-cream/15 pt-5">
            <h2 className="font-black text-lg text-lime-accent uppercase mb-4">
              {mounted && isEn ? "Contact Form" : "Form Kontak"}
            </h2>

            {status === "success" ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <CheckCircle
                  size={48}
                  weight="fill"
                  className="text-lime-accent"
                />
                <p className="font-black text-lime-accent text-lg">
                  {mounted && isEn ? "Message Sent!" : "Pesan Terkirim!"}
                </p>
                <p className="text-sm text-warm-cream/70 max-w-sm">
                  {mounted && isEn ? "Thank you for reaching out. We will read every message we receive." : "Terima kasih sudah menghubungi kami. Kami akan membaca setiap pesan yang masuk."}
                </p>
                <button
                  onClick={() => setStatus("idle")}
                  className="mt-2 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-5 py-2 text-xs font-extrabold text-charcoal-text transition hover:bg-light-beige active:translate-y-0.5 cursor-pointer"
                >
                  {mounted && isEn ? "Send Another Message" : "Kirim Pesan Lagi"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-name"
                      className="text-xs font-black uppercase text-warm-cream/60"
                    >
                      {mounted && isEn ? "Name" : "Nama"}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, name: e.target.value }))
                      }
                      className="bg-charcoal-text/30 border-2 border-warm-cream/20 text-warm-cream px-3 py-2.5 text-sm font-bold focus:border-lime-accent focus:outline-none transition"
                      style={{ borderRadius: "var(--radius-subtle)" }}
                      placeholder={mounted && isEn ? "Your name" : "Nama kamu"}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="contact-email"
                      className="text-xs font-black uppercase text-warm-cream/60"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, email: e.target.value }))
                      }
                      className="bg-charcoal-text/30 border-2 border-warm-cream/20 text-warm-cream px-3 py-2.5 text-sm font-bold focus:border-lime-accent focus:outline-none transition"
                      style={{ borderRadius: "var(--radius-subtle)" }}
                      placeholder="email@contoh.com"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-subject"
                    className="text-xs font-black uppercase text-warm-cream/60"
                  >
                    {mounted && isEn ? "Subject" : "Subjek"}
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, subject: e.target.value }))
                    }
                    className="bg-charcoal-text/30 border-2 border-warm-cream/20 text-warm-cream px-3 py-2.5 text-sm font-bold focus:border-lime-accent focus:outline-none transition"
                    style={{ borderRadius: "var(--radius-subtle)" }}
                    placeholder={mounted && isEn ? "Bug Report / Feature Suggestion / Others" : "Laporan Bug / Saran Fitur / Lainnya"}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-message"
                    className="text-xs font-black uppercase text-warm-cream/60"
                  >
                    {mounted && isEn ? "Message" : "Pesan"}
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    value={formData.message}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, message: e.target.value }))
                    }
                    className="bg-charcoal-text/30 border-2 border-warm-cream/20 text-warm-cream px-3 py-2.5 text-sm font-bold focus:border-lime-accent focus:outline-none transition resize-none"
                    style={{ borderRadius: "var(--radius-subtle)" }}
                    placeholder={mounted && isEn ? "Write your message here..." : "Tulis pesan kamu di sini..."}
                  />
                </div>

                {status === "error" && (
                  <div className="flex items-center gap-2 rounded-xl border border-burnt-orange/40 bg-burnt-orange/10 p-3 text-xs font-bold text-burnt-orange">
                    <WarningCircle size={15} weight="bold" className="shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="flex items-center justify-center gap-2 rounded-full border-2 border-charcoal-text border-b-4 bg-lime-accent px-5 py-3 text-sm font-black text-charcoal-text transition hover:bg-lime-deep active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                >
                  {status === "loading" ? (
                    <>
                      <Spinner size={16} className="animate-spin" />
                      {mounted && isEn ? "Sending..." : "Mengirim..."}
                    </>
                  ) : (
                    <>
                      <PaperPlaneRight size={16} weight="fill" />
                      {mounted && isEn ? "Send Message" : "Kirim Pesan"}
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Response Time Note */}
          <div className="bg-charcoal-text/20 border border-warm-cream/10 p-4 text-xs text-warm-cream/60 leading-relaxed" style={{ borderRadius: "var(--radius-subtle)" }}>
            <strong className="text-warm-cream/80">{mounted && isEn ? "Response Time:" : "Waktu Respons:"}</strong>{" "}
            {mounted && isEn
              ? "We are a small team developing this platform independently, so please bear with us if the response is not instant. However, we will read every message we receive."
              : "Kami adalah tim kecil yang mengembangkan platform ini secara mandiri, jadi mohon bersabar jika respons tidak instan. Namun setiap pesan pasti kami baca."}
          </div>
        </section>
    </StaticPageShell>
  );
}

export default function ContactPage() {
  return (
    <Suspense>
      <ContactContent />
    </Suspense>
  );
}
