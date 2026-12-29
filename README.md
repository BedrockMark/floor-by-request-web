# Floor by Request — Onboarding & Living Wiki Website

Standalone static onboarding site and auto-synced item wiki for **Floor by Request** (`../suggestions`), built with **Astro 5** (`output: "static"`), **Preact**, and **TypeScript**.

- **Play the game:** https://bigjoybig.itch.io/floor-by-request
- **Suggest a floor on Discord:** https://discord.gg/BcQUSeUQaV
- **Public Privacy Notice route:** `/privacy` (suitable for Discord Developer Portal Privacy Policy URL)

---

## Local Development

Requires **Node.js 24+** (`npm`).

```powershell
npm install
npm run dev
```

### Verification & Build

```powershell
npm test
npx astro check
npm run build
npm run preview
```

---

## Syncing Data & Assets After a Game Release

`npm run build` reads **only** committed files in `src/data/` and `public/assets/` — there is zero cross-repo coupling in CI/Vercel.

Whenever a new version ships in the sibling game repository (`e:\GameDev\suggestions`):

1. Run the read-only exporter from `e:\GameDev\suggestions`:

```powershell
.venv\Scripts\python.exe tools/wiki_export.py --out ../floor-by-request-web
```

   Pass `--include-credits` only after reviewing approved player display names (every included player name is printed to stdout).

2. Inspect the diff, verify, and build in `e:\GameDev\floor-by-request-web`:

```powershell
git diff src/data/
npm test
npx astro check
npm run build
```

3. Commit and push to trigger automatic Vercel deployment.

---

## Asset Licensing & Privacy Boundaries

- **Never read or copied:** `../suggestions/private/`, `.env`, `briefs/`, `.snapshots/`, `.source_assets/`, or raw LimeZu tilesets / layered character sheets.
- **Verbatim copies allowed only for `pack == "made"`** (verified against `assets/ASSETS.json`), plus CC0 `monogram.ttf`.
- **Derived visuals only:** opaque flattened 2× nearest-neighbor room dioramas (`public/assets/rooms/*.webp`), opaque rider portrait cards (`public/assets/riders/*.webp`), and full gameplay showcase screenshots (`public/assets/screenshots/*.webp`).
- **Credits:** Modern Interiors, Modern Exteriors, and Modern Farm by [LimeZu](https://limezu.itch.io); `monogram` by datagoblin (CC0); Godot Engine (MIT). Game, code, and generated sounds built with Claude; every version played and approved by a human.

---

## CI/CD & Vercel Hobby Deployment

- **GitHub Actions CI (`.github/workflows/ci.yml`)** runs on every push to `main` and every pull request: `npm ci`, `npm test`, `npm run check`, `npm run build`, static route smoke checks, and exported-data privacy checks.
- **Vercel CD (`vercel.json`)** runs `npm run verify` (`npm test && npm run check && npm run build`) before publishing `dist/`, so failing tests or type errors automatically block broken deployments.
- **Canonical URL resolution (`astro.config.mjs`)** prioritizes `SITE_URL` -> `VERCEL_PROJECT_PRODUCTION_URL` (production) -> `VERCEL_URL` (previews) -> fallback.

### One-time Vercel Dashboard Setup

1. Open **Vercel Dashboard** -> **Add New -> Project** -> import `BedrockMark/floor-by-request-web`.
2. Confirm auto-detected settings (`vercel.json` supplies Framework **Astro**, Install `npm ci`, Build `npm run verify`, Output `dist`).
3. *(Optional)* Add `SITE_URL=https://<your-custom-domain>` under **Settings -> Environment Variables** if you later bind a custom domain.
4. Click **Deploy** — pushes to `main` auto-deploy to Production and pull requests get Preview URLs.
