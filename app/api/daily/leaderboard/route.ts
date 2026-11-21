import { type NextRequest, NextResponse } from "next/server";
import { getDailyLeaderboard } from "@/lib/redis";
import { getWibDateString } from "@/lib/cosmetics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const langParam = request.nextUrl.searchParams.get("lang");
  const lang = langParam === "en" ? "en" : "id";
  const dateStr = getWibDateString();

  try {
    const { entries, totalPlayers } = await getDailyLeaderboard(dateStr, lang, 20);
    return NextResponse.json({
      success: true,
      date: dateStr,
      lang,
      totalPlayers,
      leaderboard: entries,
    });
  } catch (err) {
    console.error("Gagal memuat leaderboard harian:", err);
    return NextResponse.json(
      { error: "Gagal memuat papan peringkat harian." },
      { status: 500 },
    );
  }
}
