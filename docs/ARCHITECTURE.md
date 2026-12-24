# BikeBrowser Architecture

> **Refreshed 2026-12-24** (docs-only pass, verified against `main` @ 63b95522). Changes from the April text: Phaser 3 -> **Phaser 4.2.1** (`package.json`); the `editor-scenes/*Base.js` + `GarageScene`/`NeighborhoodScene` pair no longer exists (retired in 59e72ffd; `editor-scenes/` now holds only an empty `asset-pack.json`); production is **Cloudflare Pages built from `main`**, not a tunnel to a dev machine. See `docs/DEPLOYMENT.md` and `docs/README-docs-index.md`.

## Overview

BikeBrowser is a child-friendly desktop app for learning about bikes through videos, projects, shopping research, and an adventure game. Built on Electron + React + Vite + Tailwind + Phaser 4.2.1 (also served as a web app on Cloudflare Pages).

## Startup Commands

| Mode | Command | What starts |
|------|---------|-------------|
| **Web dev (recommended)** | `npm run dev:web` | Vite + API server (concurrently) |
| Electron dev | `npm run dev` | `scripts/dev-start.js`: kills stale dev processes, **auto-starts `cloudflared tunnel run bikebrowser` on Windows** (warns "bike-browser.com will be unavailable" if cloudflared is missing), then runs `dev:stack` = Vite + Electron (API auto-starts in main process) |
| Vite only | `npm run dev:react` | Vite renderer only (no search/shopping) |
| API server only | `npm run server` | Express API on :3001 |
| Production build | `npm run build` | Vite production build |
| Rebuild native modules | `npm run rebuild:native` | Recompiles better-sqlite3 for Electron ABI |
| Dev tunnel | `npm run tunnel` | `cloudflared tunnel run bikebrowser` (dev/LAN use; also auto-started by `npm run dev`). NOT production (production = Cloudflare Pages, see below) |
| Health check | `npm run check:health` | Verifies all services, native modules, tunnel |

## Native Modules

BikeBrowser uses `better-sqlite3`, a C++ native module that must be compiled against the correct Node ABI. Electron has its own ABI (different from system Node), so after `npm install` or Electron version changes, native modules must be rebuilt:

```bash
npm run rebuild:native
```

This runs `@electron/rebuild -f -w better-sqlite3` against the project's Electron version. A `postinstall` hook also runs this automatically.

**Symptoms of ABI mismatch:** Electron crashes at startup with `NODE_MODULE_VERSION X was compiled against a different Node.js version`. Fix: run `npm run rebuild:native`.

## Production and Public Access

**Production (`bike-browser.com`) is Cloudflare Pages, built from GitHub `main`** by `.github/workflows/deploy-cloudflare-pages.yml` (`npm ci`, `npm run build`, output dir `build`, see `wrangler.toml`). Server-side routes run as Pages Functions in `functions/api/` (`health`, `profile`, `rank`, `search`, `spelling-ocr`, `videos`) `functions/assets/[[path]].js` and `functions/game/[[path]].js`. The full procedure and deploy-verification steps are in `docs/DEPLOYMENT.md`.

**Never route the public production host to a local Vite server via a Cloudflare Tunnel.** The earlier version of this document described exactly that (`bike-browser.com` -> `localhost:5173`); production has moved to Pages and `docs/DEPLOYMENT.md` forbids it. The startup scripts still launch that tunnel, though (next paragraph).

`npm run tunnel` (`cloudflared tunnel run bikebrowser`) still exists in `package.json`, and the tunnel is still started automatically: `npm run dev` does it via `scripts/dev-start.js` (lines ~175-215, Windows only, reuses a running cloudflared) and `scripts/start-all.ps1` (~line 176-200, with retries). Treat it as a dev/LAN convenience, not production; which hostnames it serves was not checked (the `private.bike-browser.com` example is unverified). `npm run check:health` reports a missing `cloudflared` process (`scripts/check-health.js` ~84-97) and blames the tunnel if the public site is unreachable, which no longer matches production being on Pages; `npm run check:production-routing` verifies routing. Whether the dev tunnel is currently configured on any machine was **not verified** in this pass.

## Service Dependencies

| Feature | Needs API Server (:3001) | Needs External API | Works Browser-Only |
|---------|-------------------------|-------------------|-------------------|
| Home, Learning, Game | No | No | Yes |
| Video search/ranking | **Yes** | YouTube API key | No |
| Shopping prices | **Yes** | eBay/Amazon keys | No |
| Build planner AI | **Yes** | DeepSeek/OpenAI | No |
| Local stores | Electron IPC only | Google Maps key | No in web |
| Project management | No | No | Yes |
| Save/load, Audio | No | No | Yes |

### Backend readiness
The renderer includes a `useBackendReady` hook that polls the API health endpoint on startup. Backend-dependent pages (e.g. YouTube search) show "Starting search services..." while waiting, and a precise error if the server fails to start.

### Electron auto-start
In Electron mode, `main.js` automatically starts the API server in-process (`apiServer = createApiServer(...)` at `src/main/main.js` line ~614 on `main` @ 63b95522). If port 3001 is already taken, it reuses the existing server.

## Process Model

```
┌────────────────┐     IPC      ┌────────────────────┐
│  Electron Main │◄────────────►│  Renderer (React)  │
│  (Node.js)     │   preload    │  (Browser context)  │
│                │   bridge     │                      │
│  - SQLite DB   │              │  - React Router      │
│  - YouTube API │              │  - Zustand stores    │
│  - AI providers│              │  - Phaser 4 game     │
│  - Search pipe │              │  - Shopping services  │
│  - Rankings    │              │  - localStorage       │
└────────────────┘              └────────────────────┘
        │
        │ HTTP
        ▼
┌────────────────┐
│  Express API   │
│  Server (:3001)│
│  - Mobile QR   │
│  - LAN access  │
│  - /search     │
│  - /rank       │
└────────────────┘
```

## Directory Structure

```
src/
├── main/               # Electron main process
│   ├── main.js         # Window mgmt, IPC handlers
│   ├── search-pipeline.js
│   ├── deepseek/       # AI provider system
│   ├── services/       # History, image intent, voice intent
│   ├── source-managers/# Content source plugins
│   ├── filters/        # Safety & shopping filters
│   └── config/         # Perf profile, AI config
├── preload/
│   └── preload.js      # Secure IPC bridge
├── renderer/
│   ├── App.jsx         # Root: Router + AppLayout
│   ├── pages/          # Route-level components
│   ├── components/     # Shared UI components
│   ├── hooks/          # React hooks (shopping, search, etc.)
│   ├── services/       # Client-side services
│   ├── game/           # Phaser 4 game system
│   │   ├── editor-scenes/ # only an empty asset-pack.json (editor base classes retired)
│   │   ├── scenes/     # 24 files (scenes, base classes, helpers); 19 scenes registered in config.js SCENE_LIST
│   │   ├── prefabs/    # Reusable object prefabs
│   │   ├── entities/   # Player, Npc
│   │   ├── systems/    # Quest, inventory, save, knowledgeState, ... (`ebikeSystem.js`/`batterySystem.js` exist but have no scene caller on main)
│   │   ├── audio/      # AudioManager, manifest, procedural
│   │   ├── data/       # Quests, items definitions
│   │   └── ui/         # HUD helpers (hudIcons.js)
│   ├── state/          # User location state
│   └── utils/          # Shared utilities
├── server/             # Express API server
├── services/           # Shared services (DB, ranking, etc.)
├── store/              # Zustand stores
├── types/              # TypeScript type definitions
├── compatibility/      # Part compatibility engine
├── learning/           # Learning path engine
├── pipeline/           # Image/voice → query pipeline
├── cache/              # LRU cache
├── utils/              # Shared utilities
└── workers/            # Web workers (ranking)
```

## Persistence Model

| Layer | Technology | Data | Scope |
|-------|-----------|------|-------|
| Main process | SQLite (better-sqlite3) | Channels, ranking cache, embed feedback, watch history | Electron-only |
| Renderer | localStorage via Zustand | Projects, items, notes, compatibility | Browser-safe |
| Renderer | localStorage | Game saves, audio settings | Browser-safe |
| API Server | JSON files | Server state, history | LAN |

## Routes

| Path | Page | Layout |
|------|------|--------|
| `/` | HomePage | Normal (header + footer) |
| `/youtube/search` | YouTubeSearchView | Normal |
| `/youtube/watch/:videoId` | VideoWatchPage | Normal |
| `/project-builder` | ProjectBuilderPage | Normal |
| `/build-planner` | BuildPlannerPage | Normal |
| `/saved-notes` | AllProjectNotesPage | Normal |
| `/shop` | ShoppingPage | Normal |
| `/safe-search` | SafeSearchPage | Normal |
| `/current-projects` | CurrentProjectsPage | Normal |
| `/play` | GamePage | **Immersive** (no chrome, 100dvh) |
| `/spelling-trainer` | SpellingTrainerApp | Normal |
| `/learn/letter-detective` | LetterDetectivePage (`/game/letter-detective` redirects here) | Normal |
| `/multiplication-trainer` | MultiplicationTrainerApp | Normal |
| `*` | redirect to `/` | - |

## Key Subsystems

### Video Ranking
Main process: `rankingEngine.js` → `featureExtractor.js` + `fastRules.js` + `db.channels`
Score = fast rules + weighted features (topical, educational, entertainment, complexity) + trust bonus + embed status

### Project Management
Zustand store: `projectStore.ts` → localStorage (`bikebrowser_projects`)
Features: items with fingerprinting, preferred/deprioritized decision engine, notes with dedup, compatibility checks

### Shopping
Renderer hooks: `useProjectShopping` → `PriceSearchService` → IPC → main process
Sources: Amazon, eBay, Walmart, local stores (Google Places)
Features: price comparison, best value, project cart, zip-aware local stores

### Game (Phaser 4)
`GameContainer.jsx` wraps the Phaser instance (`phaser` 4.2.1). `src/renderer/game/config.js` registers **19 scenes** in `SCENE_LIST` (ZuzuGarageScene is the boot scene for new games; the rest: MaterialLab, ThermalRig, Overworld, StreetBlock, DesertEdge, DogPark, LakeEdge, SportsFields, CommunityPool, DesertTrail, Mountain, Explainer, CognitiveQuest, WorldMap, DesertForaging, CopperMine, SaltRiver, DryWash). Scene keys are written as string literals so production minification cannot break saved-scene restore (`tests/act1-scene-keys.test.mjs`). The old `GarageScene`/`NeighborhoodScene` were retired in commit 59e72ffd.

Quest system: pure functions operating on save state. Audio: Web Audio API with volume buses, procedural fallback for missing assets.

**Layouts are data, not code.** Scene positions come from `public/layouts/<scene>.layout.json` (17 files) via `loadLayout`; scene files must not contain literal pixel coordinates (see `CLAUDE.md` / `AGENTS.md`). A dev-only F2 layout editor (`LayoutEditorOverlayScene`, enabled by `import.meta.env.DEV` or `VITE_LAYOUT_EDITOR=true`) edits those JSON files.

**Art** is declared in `docs/act1-art-manifest.json` and compiled into `src/game/assets/act1ArtRegistry.js` (see `docs/act1-art-integration.md`).

**Phaser Editor:** the editor-driven base-class workflow described in earlier versions of this file is no longer how scenes are built; see `docs/PHASER_EDITOR_MIGRATION.md` (historical). `phasereditor2d.config.json` and `public/game/editor-assets/packs/*.json` still exist; `preload-pack.json` and `neighborhood-scene-pack.json` each still reference `neighborhood_world_v1`, `audio-pack.json` lists music and stingers, and the garage/ui packs are empty.
