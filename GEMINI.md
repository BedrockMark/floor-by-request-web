# Project Memory — Floor by Request Web

Standalone static onboarding site and living wiki for **Floor by Request** (`../suggestions`), built with Astro 5 (`output: "static"`), Preact, and TypeScript.

## Key pointers

- Project overview and deployment guide -> `README.md`
- Original specification -> `HANDOFF.md`
- Site configuration and Vercel deploy rules -> `astro.config.mjs`, `vercel.json`
- CI workflow -> `.github/workflows/ci.yml`
- Verification commands -> `npm test`, `npm run check`, `npm run build` (or `npm run verify`; set `ASTRO_TELEMETRY_DISABLED=1` when offline/sandboxed)
- Data/asset sync from game repo -> run `.venv\Scripts\python.exe tools/wiki_export.py --out ../floor-by-request-web` inside `../suggestions`

## Git note

- Commit permission: granted by user (2026-12-29) — commit and push without asking.
- Remote: `origin` -> `https://github.com/BedrockMark/floor-by-request-web.git` (branch: `main`).
