"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getOrCreateClientId } from "@/lib/client-id";
import { useUiLang } from "@/lib/use-ui-lang";

export default function OnlineCountWidget() {
  const pathname = usePathname();
  const [count, setCount] = useState<number | null>(null);
  const uiLang = useUiLang();
  const language = uiLang;

  useEffect(() => {
    if (pathname?.startsWith("/room/")) return;

    const clientId = getOrCreateClientId();

    const fetchCount = async () => {
      try {
        const res = await fetch(`/api/online-count?clientId=${encodeURIComponent(clientId)}`);
        if (res.ok) {
          const data = await res.json();
          if (typeof data.count === "number") {
            setCount(data.count);
          }
        }
      } catch (err) {
        console.warn("Gagal mengambil jumlah pemain online:", err);
      }
    };

    void fetchCount();
    const interval = setInterval(fetchCount, 45000);
    return () => clearInterval(interval);
  }, [pathname]);

  const isRoomPage = pathname?.startsWith("/room/");
  if (isRoomPage || count === null) return null;

  return (
    <div
      className="flex items-center gap-1.5 rounded-full border-2 border-charcoal-text border-b-3 bg-pure-white px-3 py-1 text-xs font-extrabold text-charcoal-text shadow-xs select-none"
      title={language === "en" ? "Active players online" : "Pemain aktif saat ini"}
    >
      <span className="inline-flex h-2 w-2 rounded-full bg-green-500" />
      <span className="tabular-nums">
        {count} {language === "en" ? "Online" : "Aktif"}
      </span>
    </div>
  );
}
