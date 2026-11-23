import { type NextRequest, after } from "next/server";

import { getSessionUsername } from "@/lib/auth-server";
import { getPacksByLanguage } from "@/lib/challenges";
import { getAllCuratedArticles } from "@/lib/solo-curated";
import { publishRoomEvent } from "@/lib/ably";
import {
  addMatchmakingRoom,
  getPlayerStats,
  getMatchmakingRooms,
  getRoom,
  removeMatchmakingRoom,
  setRoom,
  updateRoomAtomically,
  popMatchmakingPath,
  pushMatchmakingPath,
  getMatchmakingPoolSize,
  getValkeyClient,
  checkRateLimit,
  resolveWikipediaRedirect,
} from "@/lib/redis";
import {
  createPlayer,
  errorResponse,
  generateRoomId,
  MAX_PLAYERS,
} from "@/lib/room";
import type { Room, WikiLanguage } from "@/lib/types";

export const dynamic = "force-dynamic";

async function fetchWikiLinks(title: string, lang: string): Promise<string[]> {
  try {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=links&titles=${encodeURIComponent(title)}&pllimit=500&plnamespace=0&format=json&origin=*`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "WikiRaceID/1.0 (https://wikiraceid.web.id; support@wikiraceid.web.id) NextJS/16",
      },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = data.query?.pages;
    if (!pages) return [];
    const pageId = Object.keys(pages)[0];
    const linksObj = pages[pageId]?.links;
    if (!linksObj || !Array.isArray(linksObj)) return [];
    return linksObj.map((l: { title: string }) => l.title).filter(Boolean);
  } catch (err) {
    console.error("Gagal mengambil link Wiki:", err);
    return [];
  }
}

async function fetchWikiLinksCached(title: string, lang: string): Promise<string[]> {
  try {
    const client = getValkeyClient();
    const cacheKey = `wiki:links:${lang}:${title}`;
    const cached = await client.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const links = await fetchWikiLinks(title, lang);
    if (links.length > 0) {
      await client.set(cacheKey, JSON.stringify(links), "EX", 300); // 5 mins
    }
    return links;
  } catch (err) {
    console.warn("[matchmaking] Cache error for links:", err);
    return fetchWikiLinks(title, lang);
  }
}

async function generateRandomWalkPath(
  lang: WikiLanguage,
  elo: number,
): Promise<{ startArticle: string; endArticle: string; path: string[] } | null> {
  let steps = 5;
  if (elo >= 1300) {
    steps = 9;
  } else if (elo >= 1100) {
    steps = 7;
  }

  const seeds = getAllCuratedArticles(lang);
  if (seeds.length === 0) return null;

  let attempts = 0;
  const startAttemptTime = Date.now();
  // Maksimal 3 percobaan atau 3 detik total untuk mencegah timeout serverless
  while (attempts < 3 && (Date.now() - startAttemptTime) < 3000) {
    attempts++;
    const startArticle = seeds[Math.floor(Math.random() * seeds.length)];
    let current = startArticle;
    const visited = new Set<string>([startArticle]);
    let success = true;

    for (let i = 0; i < steps; i++) {
      const links = await fetchWikiLinksCached(current, lang);
      const candidates = links.filter((l) => !visited.has(l));
      if (candidates.length === 0) {
        success = false;
        break;
      }
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      visited.add(next);
      current = next;
    }

    if (success && current !== startArticle) {
      return { startArticle, endArticle: current, path: Array.from(visited) };
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";

  // Rate limit: Maksimal 5 matchmaking request per menit per IP
  const { allowed } = await checkRateLimit(ip, "matchmaking", 5, 60);
  if (!allowed) {
    return errorResponse("Terlalu banyak permintaan matchmaking. Silakan coba lagi nanti.", 429);
  }

  // 1. Verifikasi Sesi (Wajib Login untuk Ranked)
  const username = await getSessionUsername();
  if (!username) {
    return errorResponse("Anda harus login untuk bermain Ranked.", 401);
  }

  let body: { clientId?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return errorResponse("Body harus JSON valid.", 400);
  }

  const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
  const language: WikiLanguage = body.language === "en" ? "en" : "id";

  if (!clientId) {
    return errorResponse("clientId wajib diisi.");
  }

  try {
    // A3: Multi-Tab Matchmaking Prevention
    // Periksa apakah username ini sudah terdaftar di lobi matchmaking aktif untuk bahasa "id" maupun "en"
    const activeLobbiesId = await getMatchmakingRooms("id");
    const activeLobbiesEn = await getMatchmakingRooms("en");
    const allLobbyIds = [...new Set([...activeLobbiesId, ...activeLobbiesEn])];

    for (const rid of allLobbyIds) {
      const activeRoom = await getRoom(rid);
      if (activeRoom && activeRoom.status === "lobby" && activeRoom.isMatchmaking) {
        const playerWithSameUsername = activeRoom.players.find(
          (p) => p.username.toLowerCase() === username.toLowerCase()
        );
        if (playerWithSameUsername) {
          // Jika clientId sama, berarti refresh/reconnect (diizinkan dan di-route ke room tersebut)
          if (playerWithSameUsername.clientId === clientId) {
            return Response.json({ roomId: activeRoom.id, room: activeRoom });
          } else {
            // Jika clientId berbeda, tolak karena bermain dari tab/browser lain
            return errorResponse("Anda sudah berada dalam antrean atau lobi Ranked di tab/perangkat lain.", 400);
          }
        }
      }
    }

    // 2. Ambil ELO pemain saat ini
    const userStats = await getPlayerStats(username);
    const userElo = userStats.elo;

    // Pilih tingkat kesulitan berdasarkan ELO pemain
    let targetDifficulty: "easy" | "medium" | "hard" = "easy";
    if (userElo >= 1300) {
      targetDifficulty = "hard";
    } else if (userElo >= 1100) {
      targetDifficulty = "medium";
    }

    // 3. Cari room matchmaking yang aktif dari Valkey (dengan lock singkat agar
    // dua pemain yang klik "Main Lagi" bersamaan tidak membuat 2 room terpisah)
    const valkey = getValkeyClient();
    const lockKey = `matchmaking:lock:${language}`;
    let lockAcquired = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const ok = await valkey.set(lockKey, "1", "EX", 4, "NX");
      if (ok === "OK") {
        lockAcquired = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    try {
    const matchmakingRoomIds = await getMatchmakingRooms(language);
    let bestRoom: Room | null = null;
    let minEloDiff = Infinity;

    for (const roomId of matchmakingRoomIds) {
      const room = await getRoom(roomId);
      if (!room) {
        // Bersihkan room yang sudah mati dari antrean
        await removeMatchmakingRoom(language, roomId);
        continue;
      }

      // Validasi kelayakan room:
      // Harus status 'lobby', isMatchmaking true, dan kuota belum penuh
      if (
        room.status !== "lobby" ||
        !room.isMatchmaking ||
        room.players.length >= MAX_PLAYERS
      ) {
        await removeMatchmakingRoom(language, roomId);
        continue;
      }

      // Cek apakah pemain sudah ada di room tersebut (misal karena refresh/reconnect)
      const alreadyInRoom = room.players.some((p) => p.clientId === clientId);
      if (alreadyInRoom) {
        return Response.json({ roomId: room.id, room });
      }

      // Pilih room dengan rata-rata ELO terdekat
      const roomAvgElo = room.averageElo ?? 1200;
      const eloDiff = Math.abs(roomAvgElo - userElo);
      if (eloDiff < minEloDiff) {
        minEloDiff = eloDiff;
        bestRoom = room;
      }
    }

    // 4. Jika ditemukan room yang cocok, bergabung secara atomik agar tidak menimpa bot/pemain lain!
    if (bestRoom) {
      const room = await updateRoomAtomically(bestRoom.id, (currentRoom) => {
        if (currentRoom.players.some((p) => p.clientId === clientId)) {
          return currentRoom;
        }
        const newPlayer = createPlayer(clientId, username, false);
        newPlayer.elo = userElo;
        currentRoom.players.push(newPlayer);

        // Hitung ulang average ELO room
        const totalElo = currentRoom.players.reduce((sum, p) => sum + (p.elo ?? 1200), 0);
        currentRoom.averageElo = totalElo / currentRoom.players.length;

        // Pemicu Auto-Start jika pemain >= 2
        if (currentRoom.players.length >= 2) {
          currentRoom.matchFoundAt = Date.now();
          if (!currentRoom.autoStartAt) {
            currentRoom.autoStartAt = Date.now() + 20000; // 20 detik countdown
          }
        }

        return currentRoom;
      });

      // Jika room sekarang penuh, hapus dari antrean matchmaking
      if (room.players.length >= MAX_PLAYERS) {
        await removeMatchmakingRoom(language, room.id);
      }

      await publishRoomEvent(room.id, "room_updated", { room });

      after(async () => {
        try {
          const size = await getMatchmakingPoolSize(language, targetDifficulty);
          if (size < 3) {
            const newPath = await generateRandomWalkPath(language, userElo);
            if (newPath) {
              await pushMatchmakingPath(language, targetDifficulty, newPath);
            }
          }
        } catch (err) {
          console.warn("Gagal mengisi kembali pool matchmaking:", err);
        }
      });

      return Response.json({ roomId: room.id, room });
    }

    // 5. Jika tidak ditemukan room, buat room matchmaking baru!

    let startArticle = "";
    let endArticle = "";
    let pathFound = false;
    let solutionRoute: string[] = [];

    // A. Coba ambil dari kolam Upstash Redis / Valkey pool
    const cachedPath = await popMatchmakingPath(language, targetDifficulty);
    if (cachedPath) {
      startArticle = cachedPath.startArticle;
      endArticle = cachedPath.endArticle;
      solutionRoute = cachedPath.path || [];
      pathFound = true;
    } else {
      // B. Jika pool kosong, generate via Random Walk secara instan
      const dynamicPath = await generateRandomWalkPath(language, userElo);
      if (dynamicPath) {
        startArticle = dynamicPath.startArticle;
        endArticle = dynamicPath.endArticle;
        solutionRoute = dynamicPath.path || [];
        pathFound = true;
      }
    }

    // C. Fallback ke preset challenge packs jika pool kosong dan random walk gagal/timeout
    if (!pathFound) {
      const allPacks = getPacksByLanguage(language);
      let filteredPacks = allPacks.filter((p) => p.difficulty === targetDifficulty);

      if (filteredPacks.length === 0) {
        if (targetDifficulty === "hard") {
          filteredPacks = allPacks.filter((p) => p.difficulty === "medium");
          if (filteredPacks.length === 0) {
            filteredPacks = allPacks.filter((p) => p.difficulty === "easy");
          }
        } else if (targetDifficulty === "medium") {
          filteredPacks = allPacks.filter((p) => p.difficulty === "easy");
          if (filteredPacks.length === 0) {
            filteredPacks = allPacks.filter((p) => p.difficulty === "hard");
          }
        }
      }

      if (filteredPacks.length === 0) {
        filteredPacks = allPacks;
      }

      if (filteredPacks.length > 0) {
        const pack = filteredPacks[Math.floor(Math.random() * filteredPacks.length)];
        startArticle = pack.startArticle;
        endArticle = pack.endArticle;
        solutionRoute = pack.solutionRoute || [];
      } else {
        startArticle = language === "en" ? "Steve Jobs" : "Pancasila";
        endArticle = language === "en" ? "Bill Gates" : "Bhinneka Tunggal Ika";
        solutionRoute = language === "en" ? ["Steve Jobs", "Bill Gates"] : ["Pancasila", "Bhinneka Tunggal Ika"];
      }
    }

    // Generate roomId yang unik
    let roomId = generateRoomId();
    for (let i = 0; i < 5; i++) {
      const existing = await getRoom(roomId);
      if (!existing) break;
      roomId = generateRoomId();
    }

    // Resolve redirects for start and end articles (if set)
    if (startArticle) {
      startArticle = await resolveWikipediaRedirect(startArticle, language);
    }
    if (endArticle) {
      endArticle = await resolveWikipediaRedirect(endArticle, language);
    }

    const hostPlayer = createPlayer(clientId, username, true);
    hostPlayer.elo = userElo;

    const newRoom: Room = {
      id: roomId,
      hostClientId: clientId,
      status: "lobby",
      language,
      gameMode: "competitive",
      startArticle,
      endArticle,
      players: [hostPlayer],
      createdAt: Date.now(),
      isMatchmaking: true,
      averageElo: userElo,
      solutionRoute,
    };

    await setRoom(newRoom);
    await addMatchmakingRoom(language, roomId);

    after(async () => {
      try {
        const size = await getMatchmakingPoolSize(language, targetDifficulty);
        if (size < 3) {
          const newPath = await generateRandomWalkPath(language, userElo);
          if (newPath) {
            await pushMatchmakingPath(language, targetDifficulty, newPath);
          }
        }
      } catch (err) {
        console.warn("Gagal mengisi kembali pool matchmaking:", err);
      }
    });

    return Response.json({ roomId, room: newRoom });
    } finally {
      if (lockAcquired) {
        await valkey.del(lockKey).catch(() => {});
      }
    }
  } catch (err) {
    console.error("Matchmaking error:", err);
    return errorResponse("Terjadi kesalahan server internal.", 500);
  }
}
