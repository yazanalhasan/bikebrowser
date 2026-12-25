# BikeBrowser docs index

Status of every markdown/doc file, as of **2026-12-24** against `main` @ 63b95522 (docs-refresh pass, WS-D). Status key: **current** = the claims named in the row were checked against the code (a "current except..." row says what was not); **stale** = partly out of date, still useful as history (a banner or note was added to the file only where its row says "banner added" or "note added"; every other stale row is an index-only judgement and the file itself is untouched); **superseded** = replaced by a newer doc; **unverified** = not checked in this pass (no status claimed). The governing design doc is `arc.md` (not edited by this pass; s8.5 also contains a gating clause, and lifting it is the owner's decision, not a docs call; its s8.5 text calling `knowledgeState` unbuilt is stale because the module `src/renderer/game/systems/knowledgeState/index.js` exists and `src/renderer/game/systems/interactionManager.js` imports it).

## Start here

| Doc | Status | Purpose |
|---|---|---|
| `arc.md` | current (owner-edited; s8.5 "knowledgeState unbuilt" is stale: the module exists and is imported by `interactionManager.js`) | Story/world/engineering design arc, act and build plans. |
| `CLAUDE.md` / `AGENTS.md` | current | Standing rule: scene layouts are data in `public/layouts/*.layout.json`, no pixel literals in scenes. |
| `docs/ARCHITECTURE.md` | current (refreshed 2026-12-24) | Process model, startup commands, scenes, deploy path, routes. |
| `docs/DEPLOYMENT.md` | current | Cloudflare Pages production from `main`, deploy verification, tunnel safety. |
| `docs/BACKLOG.md` | stale (index-only, no banner) | Product backlog, completed items stop at the M2 game milestone. |

## Root-level docs (April 2026 MVP era)

| Doc | Status | Purpose |
|---|---|---|
| `README.md` | stale (note added) | MVP overview; omits the game and Cloudflare Pages. |
| `DOCS_INDEX.md` | superseded by this file | Old MVP-only index. |
| `STATUS.md` | superseded | "MVP complete" snapshot, 2026-04-09. |
| `NEXT_STEPS.md` | superseded | First-run checklist for the MVP. |
| `GETTING_STARTED.md`, `SETUP.md`, `QUICKSTART.md` | stale (banner added) | Install/run guides written for April; not re-run. |
| `DEVELOPMENT.md` | stale (banner added) | MVP development notes (ranking pipeline, roadmap). |
| `API_INTEGRATION.md`, `API_QUICK_REFERENCE.md` | stale (unverified; banner added) | External API (YouTube, eBay, etc.) integration notes. |
| `UX_SAFETY_SYSTEM.md`, `UX_SAFETY_CHECKLIST.md` | stale (unverified; banner added) | UX-safety rules/audit hook for the browser shell; `uxSafety.js` and `useUXAudit.js` still exist. Not the child-safety lockdown (parent PIN etc.), which `docs/act1-gap-analysis.md` lists as "not in this branch" (not verified here as unbuilt on main). |
| `OPTIMIZATION_SUMMARY.md`, `OPTIMIZATION_QUICK_START.md`, `PERFORMANCE_OPTIMIZATION_GUIDE.md` | stale - **unmeasured claims** (banner added) | April performance work; no benchmark in the repo backs the numbers. |

## docs/

| Doc | Status | Purpose |
|---|---|---|
| `docs/PHASER_EDITOR_MIGRATION.md` | stale / historical (banner added) | Plan for editor-authored scenes; the scenes and base classes it names are gone. |
| `docs/SYSTEM_AUDIT.md` | stale (dated 2026-04-14; banner added) | April audit of game systems; points to the 2026-12-24 audit. |
| `docs/AI_RESOURCE_ROUTING.md` | unverified | AI task routing (CPU / local GPU / cloud) design via `window.api.ai.orchestrate` (the preload bridge exists). |
| `docs/MOBILE-WEB-COMPAT.md` | unverified (note added on the tunnel wording only; the `window.api` rules were not re-verified) | Rules for running with and without `window.api`. |
| `docs/act1-art-integration.md` | current counts (refreshed); body = 2026-11-26 delivery notes | How the Act 1 art was integrated; 343 manifest entries / 293 PNGs. |
| `docs/act1-art-manifest.json` | current | Machine-readable art manifest (343 entries); compiled into `src/game/assets/act1ArtRegistry.js`. |
| `docs/act1-art-style-guide.md` | current | Art style guide for Act 1 (and the bar for Act 2 art). |
| `docs/act1-art-reused-assets.md` | current (117 reused, matches manifest) | Where the reused assets came from. |
| `docs/act1-art-screens/` | current (captured 2026-11-26) | One screenshot per Act 1 scene. |
| `docs/act1-gap-analysis.md` | current as of 2026-11-26 | Act 1 vs `arc.md` gaps; records deferred child-safety lockdown. |
| `docs/garage-showcase-slots.md` | current (refreshed) | Showcase art slots: 5 files exist, behind `?showcase` (off by default). |
| `docs/hud-icon-slots.md` | current (verified; note added) | 97 HUD/item/shop icon slots, all with art, behind `?hudicons` (off by default). |
| `docs/art/ART_BIBLE.md`, `ASSET_GENERATION_PROMPTS.md`, `ASSET_PIPELINE.md` | stale (unverified, index-only, no banner) | Early art direction and prompts (painterly look; the shipped style is the pixel-art guide above). |
| `docs/drywash-ground-manifest.json`, `purple-edge-audit.json`, `purple-ring-lab.json` | unverified | Data/audit outputs for the Dry Wash ground and purple-spoke edge checks. |
| `docs/BIOLOGY_SPINE.md` | current as of 2026-12-25 (added after the refresh pass) | Biology spine stages 0-7 mapped to board cards, merge points, claim sources, open decisions (card #281). |

## Subsystem docs next to the code

| Doc | Status | Purpose |
|---|---|---|
| `src/renderer/game/systems/knowledgeState/knowledge-state-substrate.md` | current-ish (module `knowledgeState/index.js` exists) | Knowledge-state design. |
| `src/renderer/game/systems/biology/biology-substrate.md`, `ecology/ecology-substrate.md` | unverified | Biology / ecology substrate designs. |
| `src/renderer/game/prefabs/README.md`, `src/renderer/devtools/README.md`, `tests/README.md`, `assets/README.md`, `client/README.md`, `server/README.md` | unverified | Local READMEs. |
| `public/game/audio/README.md`, `AUDIO_CREDITS.md`, `public/assets/ecology/ATTRIBUTION.md` | unverified | Audio/art credits and attribution. |

## .claude/ (agent tooling)

`.claude/` (agents, agent-memory, bugs, plans, reports, swarm) is a **frozen April 2026 snapshot** of the swarm-orchestrator workflow. Do not route work through `swarm-orchestrator`. The executable standing rules from it (no amend in dispatch, workers do not touch orchestration files, systems-not-quests, runtime-reality validation before removals, no string-literal dynamic imports to missing modules, tag PASS runtime-validated vs static-only, layout-JSON rule) still apply. Per the 2026-12-24 audit.

## Outside the repo

`C:\dev\bikebrowser-handoff\` holds the audit (`AUDIT-2026-12-24-claude-eb.md`), the Act 2 e-bike build plan and status files. They are working documents, not repo docs.
