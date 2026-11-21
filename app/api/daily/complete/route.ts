import { type NextRequest, NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth-server";
import { completeDailyChallenge } from "@/lib/redis";
import { getWibDateString } from "@/lib/cosmetics";
import { errorResponse } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const username = await getSessionUsername();
  if (!username) {
    return errorResponse("Anda harus login untuk mencatat tantangan harian.", 401);
  }

  let run: { lang: string; clicks: number; duration: number } | undefined;
  try {
    const body = await request.json();
    const lang = body?.lang === "en" ? "en" : "id";
    const clicks = Number(body?.clicks);
    const duration = Number(body?.duration);
    if (
      Number.isFinite(clicks) &&
      clicks >= 0 &&
      clicks <= 1000 &&
      Number.isFinite(duration) &&
      duration >= 0 &&
      duration <= 86400
    ) {
      run = {
        lang,
        clicks: Math.floor(clicks),
        duration: Math.floor(duration),
      };
    }
  } catch {
    // Body opsional untuk kompatibilitas mundur
  }

  const dateStr = getWibDateString();

  try {
    const result = await completeDailyChallenge(username, dateStr, run);

    return NextResponse.json({
      success: true,
      streak: result.newStreak,
      streakUpdated: result.success,
      pointsEarned: result.pointsEarned,
      runRecorded: result.runRecorded,
      message: result.success
        ? `Tantangan harian selesai! Streak bertambah & +${result.pointsEarned} WikiPoints.`
        : "Tantangan harian sudah diselesaikan hari ini.",
    });
  } catch (err) {
    console.error("Gagal memproses penyelesaian tantangan harian:", err);
    return errorResponse("Terjadi kesalahan server saat menyimpan tantangan harian.", 500);
  }
}
