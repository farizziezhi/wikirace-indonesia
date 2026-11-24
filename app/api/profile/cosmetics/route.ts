import { type NextRequest } from "next/server";
import { getSessionUsername } from "@/lib/auth-server";
import { getCosmeticById, type CosmeticKind } from "@/lib/cosmetics";
import { updatePlayerCosmetic } from "@/lib/redis";
import { errorResponse } from "@/lib/room";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const username = await getSessionUsername();
  if (!username) {
    return errorResponse("Anda harus masuk terlebih dahulu.", 401);
  }

  let body: { action?: unknown; cosmeticId?: unknown; kind?: unknown };
  try {
    body = await request.json();
  } catch {
    return errorResponse("Body harus JSON valid.", 400);
  }

  const action = body.action;
  if (action !== "buy" && action !== "equip" && action !== "unequip") {
    return errorResponse("Aksi tidak valid.", 400);
  }

  if (action === "unequip") {
    const kind: CosmeticKind | null =
      body.kind === "avatar" ||
      body.kind === "frame" ||
      body.kind === "color" ||
      body.kind === "confetti" ||
      body.kind === "badge" ||
      body.kind === "sfx"
        ? body.kind
        : null;
    if (!kind) {
      return errorResponse("Jenis kosmetik tidak valid.", 400);
    }
    const result = await updatePlayerCosmetic(username, "", "unequip", kind, 0);
    if (!result.ok) return errorResponse(result.error ?? "Gagal melepas kosmetik.", 400);
    return Response.json({ success: true, stats: result.stats });
  }

  const cosmeticId = typeof body.cosmeticId === "string" ? body.cosmeticId : "";
  const item = getCosmeticById(cosmeticId);
  if (!item) {
    return errorResponse("Item kosmetik tidak ditemukan.", 404);
  }

  try {
    const result = await updatePlayerCosmetic(
      username,
      item.id,
      action,
      item.kind,
      item.cost,
    );
    if (!result.ok) {
      return errorResponse(result.error ?? "Gagal memproses kosmetik.", 400);
    }
    return Response.json({ success: true, stats: result.stats });
  } catch (err) {
    console.error("Gagal memperbarui kosmetik:", err);
    return errorResponse("Gagal menyimpan perubahan kosmetik.", 500);
  }
}
