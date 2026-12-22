# 🏎️ WikiRace Indonesia

[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-38BDF8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Ably](https://img.shields.io/badge/Ably-Realtime_PubSub-FD9E2B?style=for-the-badge&logo=ably)](https://ably.com/)
[![Upstash Redis](https://img.shields.io/badge/Upstash_Redis-Serverless-FF4438?style=for-the-badge&logo=redis)](https://upstash.com/)

**WikiRace Indonesia** is a real-time multiplayer racing game built on Indonesian Wikipedia articles. Challenge friends to sprint from a starting article to a destination article as fast as possible — by clicking only the links inside the articles!

The design is inspired by a **"Lando Norris Modern Racing Premium"** theme — blending a classic *warm cream* base, *deep forest charcoal* text, and a dynamic F1-style *lime green* accent.

**English (this version)** | [Bahasa Indonesia](./README.id.md)

---

## ✨ Features

- 🏎️ **Real-time Multiplayer (up to 8 players):** Fully powered by **Ably Pub/Sub** for instant action sync and page navigation.
- 💬 **Real-time Chat & Reactions:** Banter and emote mid-race with an integrated chat panel and floating emoji reactions.
- 🏆 **Timing Screen Podium:** An automatic final leaderboard styled like a professional race timing screen, including achievement badges.
- 🎲 **Surprise Me & Challenge Packs:** Hosts can pick from 14+ curated challenge packs or roll dice for a random article (Wikipedia API) for instant races.
- 🔗 **Dynamic OpenGraph Image Sharing:** Every time you share a room link or race result, social media previews (Discord, WhatsApp, Telegram, etc.) automatically display up-to-date article info and winner names pulled from the Redis database.
- 📱 **Mobile-first Responsive Design:** Wikipedia content is cleaned and optimized to read comfortably on both desktop and phone screens.

---

## 🛠️ Tech Stack

Built with a high-performance, serverless-first approach:

- **Frontend & Routing:** [Next.js](https://nextjs.org/) (App Router, React 19)
- **Real-time Channel:** [Ably Realtime SDK](https://ably.com/) (secure token auth, API key never exposed to the client)
- **State Management:** [Upstash Redis](https://upstash.com/) (instant, distributed storage for room metadata with automatic 24h TTL)
- **Styling System:** [Tailwind CSS v4](https://tailwindcss.com/) (custom Lando Norris color palette, Geist typography, tactile shadows, micro-animations)
- **Content API:** Wikipedia MediaWiki API (client-side search autocomplete and free random-article generator)

---

## 📦 Folder Structure

```plain
wikirace-id/
├── app/
│   ├── api/                    # Route handlers (room state, chat, navigation, Ably auth)
│   ├── room/
│   │   └── [roomId]/
│   │       ├── page.tsx        # Gameplay client component (Lobby/Game/Results)
│   │       └── opengraph-image.tsx # Dynamic OG image generator for a single room
│   ├── icon.tsx                # Dynamic favicon (Next.js OG)
│   ├── apple-icon.tsx          # Dynamic Apple Touch Icon
│   ├── opengraph-image.tsx     # Global dynamic OG image
│   ├── layout.tsx              # Root HTML wrapper
│   └── page.tsx                # Home / Landing page
├── components/                 # Modular UI components (WikiArticle, Results, Lobby, etc.)
├── lib/                        # Database client config, Wikipedia helpers, and types
├── docs/                       # Technical architecture, user flow, and deployment guide
└── public/                     # Static assets (sounds, icons)
```

---

## 🚀 Getting Started Locally

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v18+) and the [pnpm](https://pnpm.io/) package manager installed.

### Steps
1. **Clone the repository:**
   ```bash
   git clone https://github.com/username/wikirace-indonesia.git
   cd wikirace-indonesia
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Configure environment variables:**
   Copy the `.env.local.example` template to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
   Open `.env.local` and fill in your values:
   - `ABLY_API_KEY`: get one from the [Ably Dashboard](https://ably.com/dashboard)
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: get these from the [Upstash Console](https://console.upstash.com/)

4. **Start the development server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ⚙️ Environment Variables

| Name | Source | Description | Access |
| :--- | :--- | :--- | :--- |
| `ABLY_API_KEY` | [Ably](https://ably.com/) | Primary API key for real-time channel authentication. | Server-only (safe) |
| `UPSTASH_REDIS_REST_URL` | [Upstash](https://upstash.com/) | REST endpoint for the serverless Redis database. | Server-only (safe) |
| `UPSTASH_REDIS_REST_TOKEN` | [Upstash](https://upstash.com/) | REST authentication token for the Redis database. | Server-only (safe) |
| `NEXT_PUBLIC_SITE_URL` | Hosting | Base URL of the website (optional, for meta tags / sharing). | Public (safe to expose) |

---

## ⚡ Build & Production

To produce a compressed, deployment-ready bundle:

```bash
pnpm build
pnpm start
```

A full guide to deploying on serverless platforms is available at [docs/deploy.md](docs/deploy.md).

---

## 📄 License

This project is licensed under the MIT License. Feel free to use, modify, and distribute this code for educational or personal purposes.

Built with 🏎️ and ☕ by [@farizziezhi](https://github.com/farizziezhi).
