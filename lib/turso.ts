import { createClient } from "@libsql/client";

let tursoInstance: ReturnType<typeof createClient> | null = null;

function getTursoClient() {
  if (!tursoInstance) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url) {
      // Selama build Next.js (prerender), environment variable dari Turso bisa kosong.
      // Kita lempar error hanya jika benar-benar diakses saat runtime.
      throw new Error("TURSO_DATABASE_URL tidak dikonfigurasi di environment variables.");
    }
    tursoInstance = createClient({
      url,
      authToken,
    });
  }
  return tursoInstance;
}

export const turso = {
  execute(args: any) {
    return getTursoClient().execute(args);
  },
  batch(args: any, mode?: any) {
    return getTursoClient().batch(args, mode);
  }
};

/**
 * Inisialisasi tabel-tabel SQLite di Turso jika belum ada.
 */
async function initDb() {
  await turso.batch([
    // Tabel users
    `CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );`,
    // Tabel sessions
    `CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );`,
    // Tabel player_stats
    `CREATE TABLE IF NOT EXISTS player_stats (
      username TEXT PRIMARY KEY,
      elo REAL DEFAULT 1200,
      games_played INTEGER DEFAULT 0,
      wins INTEGER DEFAULT 0,
      losses INTEGER DEFAULT 0,
      equipped_title TEXT DEFAULT '',
      daily_streak INTEGER DEFAULT 0,
      last_daily_challenge_completed_at TEXT DEFAULT ''
    );`,
    // Tabel matches baru
    `CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      elo_change REAL NOT NULL,
      start_article TEXT NOT NULL,
      end_article TEXT NOT NULL,
      clicks INTEGER NOT NULL,
      duration INTEGER NOT NULL,
      won INTEGER NOT NULL,
      played_at INTEGER NOT NULL
    );`,
    // Tabel donators
    `CREATE TABLE IF NOT EXISTS donators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      amount INTEGER NOT NULL DEFAULT 0,
      message TEXT,
      created_at INTEGER NOT NULL
    );`,
    // Tabel daily_runs (percobaan pertama per hari per bahasa dihitung untuk leaderboard harian)
    `CREATE TABLE IF NOT EXISTS daily_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_str TEXT NOT NULL,
      lang TEXT NOT NULL,
      username TEXT NOT NULL,
      clicks INTEGER NOT NULL,
      duration INTEGER NOT NULL,
      completed_at INTEGER NOT NULL,
      UNIQUE(date_str, lang, username)
    );`
  ], "write");

  // Migrasi kolom baru untuk DB yang sudah ada
  const migrations = [
    "ALTER TABLE player_stats ADD COLUMN equipped_title TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN daily_streak INTEGER DEFAULT 0;",
    "ALTER TABLE player_stats ADD COLUMN last_daily_challenge_completed_at TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN points INTEGER DEFAULT 0;",
    "ALTER TABLE player_stats ADD COLUMN unlocked_cosmetics TEXT DEFAULT '[]';",
    "ALTER TABLE player_stats ADD COLUMN equipped_frame TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN equipped_name_color TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN equipped_avatar TEXT DEFAULT 'avatar_wikibot';",
    "UPDATE player_stats SET equipped_avatar = 'avatar_wikibot' WHERE equipped_avatar IS NULL OR equipped_avatar = '';",
    "ALTER TABLE player_stats ADD COLUMN equipped_confetti TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN equipped_badge TEXT DEFAULT '';",
    "ALTER TABLE player_stats ADD COLUMN equipped_sfx TEXT DEFAULT '';",
    "ALTER TABLE users ADD COLUMN google_sub TEXT;",
    "ALTER TABLE users ADD COLUMN email TEXT;",
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;",
  ];
  for (const sql of migrations) {
    try {
      await turso.execute(sql);
    } catch {
      // Abaikan error jika kolom sudah ada
    }
  }
}

let dbInitializedPromise: Promise<void> | null = null;

/**
 * Memastikan database sudah diinisialisasi sebelum melakukan query.
 */
export async function ensureDbInitialized(): Promise<void> {
  if (!dbInitializedPromise) {
    dbInitializedPromise = initDb().catch((err) => {
      console.error("Gagal inisialisasi Turso DB:", err);
      dbInitializedPromise = null; // Coba lagi di request berikutnya jika gagal
      throw err;
    });
  }
  return dbInitializedPromise;
}
