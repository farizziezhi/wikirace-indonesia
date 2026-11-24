import { type NextRequest } from "next/server";
import { getPlayersCosmetics } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("usernames") ?? "";
  const usernames = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  if (usernames.length === 0) {
    return Response.json({ cosmetics: {} });
  }

  try {
    const cosmetics = await getPlayersCosmetics(usernames);
    return Response.json({ cosmetics });
  } catch (err) {
    console.error("Gagal memuat kosmetik pemain room:", err);
    return Response.json({ cosmetics: {} });
  }
}
