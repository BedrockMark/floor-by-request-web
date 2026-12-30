# Floor by Request — Onboarding & Wiki Website Handoff Plan

> Start the page redesign with [Rooms beyond the lobby](docs/work/hotel-interiors.md).
> Its layout and interaction proposals take precedence for this work.
> Keep the data, licensing and privacy requirements below.

This document is the complete implementation specification for building the standalone onboarding and wiki website for **Floor by Request** (`e:\GameDev\suggestions`) inside this sibling repository (`e:\GameDev\floor-by-request-web`).

Execute this plan end-to-end without redesigning its core architecture unless a concrete technical constraint forces a change.

---

## 1. Mission, Identity & Non-Negotiable Rules

### What this site must achieve
1. **30-second interactive onboarding ("Fit for strangers")**: Solve the playtest gaps documented in `e:\GameDev\suggestions\docs\work\milestones.md` — teach newcomers (desktop and phone) what the number above a rider means, how lift coasting and `±3 px` perfect stops feel, who spoils whom, how Sweep combos work, and how to summon an item at the Front Desk.
2. **Auto-synced living Wiki**: Reflect every enabled item in `e:\GameDev\suggestions\content/*/card.json`, traits, tuning, limits, and release history from one export command. Zero hand-duplicated wiki markdown that drifts from the game.
3. **Community conversion loop**: Drive visitors cleanly between **Play on itch.io** (`https://bigjoybig.itch.io/floor-by-request`), **Discord `#suggestions`** (`https://discord.gg/BcQUSeUQaV`), **Item permalink cards** (`/item/F06`), and a permanent public **Privacy Notice** (`/privacy`) usable as Discord Developer Portal's Privacy Policy URL.

### Anti-template design oath
- **Do NOT** build a generic documentation template (no Starlight/Docusaurus/Nextra look, no white/gray docs sidebar, no rounded-xl cards, no blur drop shadows, no gradient SaaS hero).
- **The website IS the hotel tower cutaway and brass elevator console** lifted directly from `core/ui/theme.gd`, `core/view/shift_view.gd`, `core/view/call_panel.gd`, `core/ui/title.gd`, `core/ui/front_desk.gd`, `core/ui/office.gd`, and `core/ui/end.gd`.
- Every container has `0px` border radius, crisp `1px`/`2px` pixel borders, and `image-rendering: pixelated` on all game imagery.

### Security, privacy & asset licensing hard boundaries
- **NEVER read or export**: `suggestions/private/`, `suggestions/.env`, `suggestions/briefs/`, `suggestions/.snapshots/`, `suggestions/credits/` (unless explicit `--include-credits` opt-in is passed by developer), or `e:\GameDev\.source_assets/` directly.
- **NEVER export raw LimeZu assets** (`Modern Interiors`, `Modern Exteriors`, `Modern Farm`, `Modern UI`): raw tilesets, single props, raw strips, or layered character sheets MUST NOT be copied into `floor-by-request-web`.
  - Allowed verbatim copies: ONLY files whose `suggestions/assets/ASSETS.json` record has `"pack": "made"`, plus `assets/fonts/monogram.ttf` (CC0) and `assets/audio/*.wav` (`pack: "made"`).
  - Allowed derived renders: flattened, opaque 2x nearest-neighbor composite room dioramas (`768x128`), flattened opaque rider portrait cards (`96x128`), and full gameplay showcase screenshots from `suggestions/docs/page/*.png`.
- **Do NOT bundle `fusion_pixel_12.ttf`** (7.1 MB CJK font). The site is English-only; use `monogram.ttf` (10.2 KB, CC0) for pixel display/UI/badges/plaques + crisp system monospace fallback for dense wiki prose/tables.
- **Attribution required** in site footer and `/credits` (or footer modal/section): credit LimeZu (`Modern Interiors`, `Modern Exteriors`, `Modern Farm`), `monogram` by datagoblin (CC0), Godot Engine (MIT), and truthful AI disclosure ("Game, code, and generated sounds built with Claude; every version played and approved by a human").
- **Windows environment facts**: OS is Windows 11, shell is PowerShell 5.1 (use `;` instead of `&&`), CRLF (`\r\n`) line endings for written files, English code comments, Node 24 / npm 11, Python 3.12 via `e:\GameDev\suggestions\.venv\Scripts\python.exe` (Pillow is installed). `ffmpeg` is **NOT** installed — do not require `ffmpeg`.

---

## 2. Architecture & Tech Stack

- **Game repo**: `e:\GameDev\suggestions` (add ONE read-only exporter script `tools/wiki_export.py`; do not modify `core/`, `content/`, `bridge/`, or `releases/`).
- **Web repo**: `e:\GameDev\floor-by-request-web` (standalone Git repo -> **Private GitHub repository** -> **Vercel Hobby Free Tier** auto CI/CD).
- **Framework**: **Astro 5** (`output: 'static'`) + **Preact** (`@astrojs/preact`) + **TypeScript** (`strict`) + custom tokenized CSS (no component libraries, no Tailwind bloat required — plain modular CSS with exact pixel tokens gives tighter 0px pixel fidelity and tiny bundle size; if Tailwind v4 is preferred, strictly disable default rounded/shadow utilities and use only custom tokens).
- **Package manager**: `npm` (`package-lock.json` committed).
- **Portability**: `output: 'static'` builds a self-contained `dist/` folder with zero server runtime, so Vercel Hobby serves pure static edge files and GitHub Pages / Cloudflare Pages remain trivial fallbacks.
- **Zero cross-repo coupling in CI**: `npm run build` in `floor-by-request-web` reads ONLY committed `src/data/*.json` and `public/assets/*`. Running `tools/wiki_export.py` is a fast local sync step (`< 2 s`) run after each game release before committing and pushing the web repo.

---

## 3. Phase 1 — Data & Asset Exporter (`e:\GameDev\suggestions\tools\wiki_export.py`)

Create `e:\GameDev\suggestions\tools\wiki_export.py` using Python 3.12 stdlib + `Pillow` (already in `suggestions/.venv`). Follow `suggestions` coding conventions (docstring header, `sys.stdout.reconfigure(encoding="utf-8", errors="replace")`).

### CLI interface
```powershell
e:\GameDev\suggestions\.venv\Scripts\python.exe tools/wiki_export.py --out ../floor-by-request-web
```
Optional flag: `--include-credits` (default `False`). When `False`, `F*` items receive `"a founding item"` and numeric player items receive `"a guest"`. When `True`, reads sanitized display names from `credits/<id>.json` (same 24-char printable strip as `tools/release.py:names_of_players()`) and prints every included player name to stdout for developer review. Never reads `private/` or raw Discord posts.

### Exported JSON files (`<out>/src/data/`)

1. **`src/data/wiki.json`**:
   - `meta`: `{ latestVersion, exportedAt, totalItems, slotCounts, gameUrl: "https://bigjoybig.itch.io/floor-by-request", discordUrl: "https://discord.gg/BcQUSeUQaV" }`
   - `traits`: verbatim from `core/traits.json` (`traits` dict + `spoils` dict)
   - `tuning`: verbatim from `core/tuning.json`
   - `limits`: verbatim from `core/limits.json`
   - `items`: sorted array of all `enabled: true` items from `content/*/card.json` (founding `F01..F33` first in numeric order, then player numeric IDs ascending). Each item object contains:
     - `id`, `slot`, `name`, `version`, `summary`, `rule`, `want`, `leftOut` (`left_out` or `null`), `gossip` (`string[]`), `links` (`string[]`), `price` (`number | null`), `traits` (`string[]`), `easier` (`boolean | null`), `share` (`number | null`), `patience` (`number | null`), `giveUpCost` (`number | null`), `calms` (`boolean`), `change` (`Record<string, number>`), `numbers` (`Record<string, number>`), `tune` (`string | null`), `sign` (`string | null`), `credit` (`string`), `isFounding` (`boolean`), `chimeIndex` (`number | null` for floors, `0..10`), `media`:
       - For `floor`: `{ kind: "room", src: "/assets/rooms/<id>.webp", width: 768, height: 128 }`
       - For `rider`: `{ kind: "portrait", src: "/assets/riders/<id>.webp", width: 96, height: 128, signIcon: "/assets/made/traits/<sign>.png" }`
       - For `luggage` / `part` / `event` / `rule`: if primary `art` entry resolves to a `pack == "made"` file in `ASSETS.json`, emit `{ kind: "strip", src: "/assets/made/<rel>", frame: [w, h], ms, first, count }` (or static `made` image); NEVER emit a LimeZu `art` path!
       - For `look` (e.g. `F31`): `{ kind: "look", roomSrc: "/assets/rooms/F31_lobby.webp", carSrc: "/assets/made/car/christmas.png" }`
       - For `sound` (e.g. `F32`): `{ kind: "sound", audioSrc: "/assets/audio/<tune>.wav" }`
       - For `fix` (e.g. `F33`): `{ kind: "portrait", src: "/assets/riders/<id>.webp", width: 96, height: 128 }` (rendered from `card.person.look`)

2. **`src/data/releases.json`**:
   - Read all `releases/*/manifest.json` sorted newest-first by semantic version (`in_order` logic from `tools/release.py`).
   - Output array of `{ version, prepared, published, itemCount, addedItems: string[], allItems: string[] }` where `addedItems` is the diff against the previous release.
   - NEVER include `sources` hashes or local file paths from `manifest.json`.

3. **`src/data/public_texts.json`**:
   - From `bridge/texts.json`: `play`, `suggestions.guidelines`, `suggestions.open_tags`, `suggestions.status_tags`, `declines`, `privacy`.
   - From `locale/credits.txt`: `creditsLines`.

### Exported media files (`<out>/public/assets/`)

1. **Font**:
   - Copy `assets/fonts/monogram.ttf` -> `public/assets/fonts/monogram.ttf` (10.2 KB).
2. **Original `made` sprites (`public/assets/made/...`)**:
   - Load `assets/ASSETS.json` into a lookup map `file -> pack`.
   - Enforce helper `assert_made(rel_path)` that raises `RuntimeError` if `pack != "made"`.
   - Copy:
     - `car/wood.png`, `car/door.png`, `car/christmas.png`
     - `title/door.png`
     - `sky/cloud_1.png`, `sky/cloud_2.png`, `sky/cloud_3.png`
     - All `traits/*.png` (`chatty`, `fragile`, `inspector`, `robber`, `rush`, `spoilt`, `sweaty`, `tourist`, `vip`)
     - All item `art` files whose `pack == "made"` (`strips/egg.png`, `strips/egg_cracking.png`, `strips/egg_chick.png`, `strips/cat_basket.png`, `strips/turbo.png`, `strips/tip_jar.png`, `strips/fifth_place.png`, `strips/sign_power.png`, `strips/sign_flip.png`, `strips/sign_secret.png`, `strips/neon_happy.png`, `strips/neon_night.png`, `props/sign_no_hurry.png`, `strips/jail_robber.png`, `strips/music_notes.png`, `strips/balloons.png`, `strips/applause_sign.png`, `strips/shop_bag.png`).
3. **Flattened room dioramas (`public/assets/rooms/<id>.webp`)**:
   - Implement `render_room(room_dict) -> Image` matching `core/view/room_view.gd:_paint()` & `draw()` at `t = 0`:
     - Canvas `384x64` RGBA.
     - Wall tile from `assets/art/rooms/walls.png`: crop `((wall[0] + 1) * 16, wall[1] * 16, 16, 32)` tiled across `x = 0..368`, `y = 0`.
     - Floor tile from `assets/art/rooms/floors.png`: crop `(floor[0] * 16, floor[1] * 16, 16, 16)` tiled across `x = 0..368` at `y = 32` and `y = 48`.
     - Soft wall shadow on floor: darken rows `y = 32, 33, 34` by `(0.24, 0.17, 0.10)` (`int(c * (1.0 - factor))`).
     - Props: alpha-composite `assets/art/{prop[0]}.png` at `(prop[1], prop[2])`.
     - Moving strips: crop frame 0 `(0, 0, frame[0], frame[1])` from `assets/art/{m.strip}.png`, alpha-composite at `(m.at[0], m.at[1])`.
     - People: composite `PersonView` layers (`body_{body}`, `eyes_{eyes}` default `1`, `outfit_{outfit}`, optional `hair_{hair}` when `> 0`, optional `{extra}`), crop idle frame 0 for facing (`right=0, up=1, left=2, down=3` -> `x = facing * 6 * 16`, `y = 32`, `w = 16`, `h = 32`), alpha-composite at `(at[0] - 8, at[1] - 32)`.
     - Flatten onto opaque `#2c2a42`, upscale `2x` (`768x128`) with `Image.Resampling.NEAREST`, save as lossless WebP (`lossless=True, quality=100`).
   - Also render `F31`'s `skin.room.F01` -> `public/assets/rooms/F31_lobby.webp`.
4. **Flattened rider portrait cards (`public/assets/riders/<id>.webp`)**:
   - Canvas `48x64` RGB opaque (no alpha export of raw LimeZu characters!):
     - Fill `#2c2a42` INK, `1px` `#3e3a55` EDGE outer border, `10px` top stripe in trait color (`traits.json[traits[0]].color`, or `#ecc860` BRASS for `fix` NPCs), subtle wood-panel wainscoting lines behind character so pixels are baked into an opaque diorama card.
     - Composite `PersonView` layers (`look`, defaulting missing keys to `{body: 1, eyes: 1, outfit: 1, hair: 1, extra: ""}`), crop `DOWN` idle frame 0 `(288, 32, 16, 32)`, alpha-composite centered at `(16, 22)`.
     - Upscale `2x` (`96x128`) `NEAREST`, save as lossless WebP.
5. **Gameplay showcase screenshots (`public/assets/screenshots/*.webp`)**:
   - Convert `docs/page/{cover,lobby,play,draft,office,mixed}.png` to lossless WebP (also keep `cover.png` as `public/og-cover.png` for Discord/Twitter OpenGraph crawlers that prefer PNG over WebP!).
6. **Procedural audio (`public/assets/audio/*.wav`)**:
   - Verify `pack == "made"` in `ASSETS.json`.
   - Copy UI/onboarding SFX: `chime_00..chime_10`, `perfect`, `door_snap`, `door_open`, `door_close`, `spoilt`, `tip`, `tick`, `choose`, `start`, `purr`, `peep`, `chat`, `buy`, `bump`, `clunk`, `giveup`.
   - Copy jukebox tunes (`tune_lift.wav`, `tune_night.wav`) — served ONLY on explicit user Play click (never preloaded!).
7. **Built-in export audit (must pass with exit code 0)**:
   - Assert zero files under `public/assets/made/` have `pack != "made"`.
   - Assert no JSON output contains forbidden substrings (`private/`, `SOURCE_ASSETS_DIR`, `godot_ai`, `C:/Users/`, `E:/GameDev/`).
   - Print summary: item count, image count, total exported MB.

---

## 4. Phase 2 — Design System & Visual Grammar

Define CSS custom properties in `src/styles/tokens.css` matching `core/ui/theme.gd`, `core/view/shift_view.gd`, and `core/traits.json` verbatim:

| Token | Hex | Game Meaning |
|---|---|---|
| `--ink` | `#2c2a42` | CallPanel / card fill |
| `--ink-hover` | `#3a3753` | Hovered choice (`Ui.choice`) |
| `--edge` | `#3e3a55` | Hard pixel border & sprite outline |
| `--edge-light` | `#5a5577` | Divider / subtle bevel |
| `--shaft` | `#34324a` | Elevator shaft background |
| `--rail` | `#54526e` | Shaft guide rail |
| `--sky` | `#74aad6` | Hotel exterior sky |
| `--grass` | `#6f9a5b` | Ground lawn |
| `--grass-top` | `#8ab86f` | Lawn 2px highlight |
| `--brass` | `#ecc860` | Plaques, active borders, floor signs |
| `--brass-hi` | `#fbe6a0` | Top specular 2px bevel on brass |
| `--brass-mid` | `#b8934a` | Inner plaque frame |
| `--brass-rivet` | `#8a6a30` | 4 corner rivets on plaques |
| `--brass-ink` | `#5c4a2a` | Engraved text on brass |
| `--paper` | `#ffecaa` | Primary warm cream text & numbers |
| `--white` | `#ffffff` | High-contrast rule text |
| `--dim` | `#a9a5c4` | Secondary labels & subtitles |
| `--good` | `#7be08a` | Perfect stop, passed target, `$PRICE` |
| `--bad` | `#eb5046` | Spoilt, missed, warning |
| `--trait-plain` | `#f4f1ff` | Plain rider |
| `--trait-rush` | `#f08a3c` | Rush (Courier) |
| `--trait-sweaty` | `#8fae3e` | Sweaty (Jogger) |
| `--trait-vip` | `#9a62d8` | VIP (Film Star) |
| `--trait-fragile` | `#4fb0dc` | Fragile (Collector) |
| `--trait-chatty` | `#e8699c` | Chatty (Gossip) |
| `--trait-robber` | `#5d6478` | Robber |

### Typography rules
- Load `monogram.ttf` via `@font-face` (`font-display: swap`).
- Use `--font-pixel: "monogram", monospace` strictly at integer pixel sizes: `16px` (micro tags), `24px`/`32px` (UI buttons, signs, labels, plaque headers), `48px`/`64px` (main headlines). Add a hard `2px 2px 0 rgba(44, 42, 66, 0.7)` drop shadow on headlines (`Ui.headline`).
- Use `--font-body: "Cascadia Mono", "Consolas", ui-monospace, monospace` at `14px`/`15px` (`line-height: 1.55`) for longer wiki paragraphs, privacy text, and rule tables so reading stays effortless at any zoom level.

### Signature reusable UI primitives (`src/components/`)
1. **`BrassPlaque.astro` / `BrassPlaque.tsx`**: Exact replica of `Ui.plaque()` — outer `2px solid var(--edge)`, fill `var(--brass)`, `2px` top highlight `var(--brass-hi)`, inset `1px solid var(--brass-mid)` frame, 4 pixel corner rivets (`4px x 4px var(--brass-rivet)`), top row `No. {id}  {name}`, middle summary in `var(--brass-ink)`, bottom credit line.
2. **`BrassSignPlate.astro`**: Exact replica of `Ui.sign_plate()` — compact top-right hotel floor sign (`1  Lobby`, `6  Jail`).
3. **`SpeechBubble.astro`**: Pixel speech bubble (`#ffffff` fill, `2px solid var(--edge)`, stepped pixel tail) for item `gossip` quotes.
4. **`TraitChip.astro`**: Colored badge (`--trait-*`) with `image-rendering: pixelated` 9x9 icon tinted dark/light based on luminance (`Ui.ink_on()`), matching `CallPanel._chip()`.
5. **`SpriteStrip.tsx`**: Renders animated `made` spritesheets (`egg_cracking`, `cat_basket`, `turbo`, `tip_jar`, `sign_power`, etc.) via CSS `background-position` + `steps(count)` at exact `ms` cadence from `card.json`, pausing cleanly under `prefers-reduced-motion`.

### Global Tower Shell (`src/layouts/TowerLayout.astro`)
- **Sky Canvas**: Full-bleed `#74aad6` sky background with slow horizontally drifting `cloud_1..3.png` (pure CSS animation, disabled under `prefers-reduced-motion`).
- **Desktop layout (`>= 1024px`)**: Centered max-width `1200px` architectural elevation:
  - **Left fixed CallPanel (`236px`)**: Exact styling of `CallPanel` (`#2c2a42`, `2px solid #3e3a55`):
    - Top HUD: `FLOOR BY REQUEST` clickable home mark, `v{latestVersion}` pill, `SOUND ON/OFF` toggle button, compact `PLAY` (itch.io) + `DISCORD` brass buttons.
    - Vertical Floor Rail:
      - On `/`: Floors `R` (Rooftop / Suggest), `6` (Front Desk), `5` (The Office), `4` (Guest Roster), `3` (Floor Directory), `2` (Training Shaft), `1` (Lobby) — clicking smooth-scrolls to that section and plays its pentatonic chime; a vertical brass car indicator (`4px` bar on the left gutter) tracks active scroll position via `IntersectionObserver`.
      - On subpages (`/wiki`, `/item/*`, `/guide`, `/suggest`, `/changelog`, `/privacy`): Primary hotel directory navigation (`Lobby /`, `Wiki /wiki`, `Guide /guide`, `Suggest /suggest`, `Log /changelog`, `Privacy /privacy`) styled as elevator call buttons with active brass indicator.
    - Bottom **Live Inspector Box** (matching `lobby.png` bottom-left): listens to custom DOM event `fbr:inspect` (`{ name, rule, trait?, signIcon?, id? }`) dispatched on hover/focus of floors, riders, traits, and office cards, showing live rule readout without cluttering cards.
  - **Structural Divider**: Thin vertical `#34324a` steel shaft trim with twin `2px` dark lift cables connecting the roof engine house down to the ground slab!
  - **Right Main Tower Column (`1fr`, min `0`)**: Stacked hotel floors separated by `4px` dark girder slabs (`#3e3a55`) with roof cornice + engine house on top and green lawn (`#6f9a5b` with `4px` `#8ab86f` grass highlight) footer at the bottom containing complete LimeZu / font / Godot / AI credits and `/privacy` link.
- **Mobile layout (`< 1024px`)**:
  - Sticky top brass-trimmed console bar (`52px` height): Brand + active floor badge, `MENU` drawer button, `SOUND` toggle, `PLAY` button.
  - Full-width stacked tower sections with horizontal scroll guard (`overflow-x: hidden`).

---

## 5. Phase 3 — Page Routes & Interactive Islands

### Route Map (`src/pages/`)
1. **`/` (`src/pages/index.astro`)** — The Vertical Hotel Tower Experience (bottom-to-top metaphor presented in natural top-to-bottom reading flow, numbered as a hotel elevation tour, with CallPanel jump buttons):
   - **Section 1 — Lobby (`#lobby`)**:
     - `LobbyDoors.tsx`: Brushed-steel double doors (`title/door.png` + mirrored copy + `FLOOR BY REQUEST` marquee header). Click / press key / click `ENTER LOBBY` parts doors (`door_snap` + `start` if sound enabled). Automatically starts open for repeat visits (`sessionStorage`), deep hashes (`#shaft`, `#desk`), `prefers-reduced-motion`, and SSR HTML (so crawlers immediately index the real hero!).
     - Behind the doors: live hotel cutaway showcase (`lobby.webp` / `play.webp` interactive tab switch), crisp 1-sentence hook (*"Drive the only lift in a hotel where every floor is somebody's idea."*), primary CTAs: **Play Free on itch.io**, **Try 30s Training Shaft** (`#shaft`), **Suggest a Floor on Discord**.
     - Quick 3-badge strip: `33 Founding Items`, `5-Shift Runs ($80 -> $170)`, `Built from Discord Wishes`.
   - **Section 2 — Training Shaft (`#shaft`) — Interactive Onboarding**:
     - `TrainingShaft.tsx` (detailed physics spec below): teaches Rider Tag Anatomy -> Coast & Stop Physics (`PERFECT ±3 px`) -> Mobile/Keyboard controls in 30 seconds.
     - Directly beneath: compact 5-Shift Run Loop strip (`Shift 1 $80` -> `Draft 1 of 3 Floors` -> `Buy 1 Item in The Office` -> ... -> `Shift 5 $170` -> `Blank Plaque`).
   - **Section 3 — Floor Directory (`#floors`)**:
     - `TowerDirectory.tsx`: Interactive stack of all Floor items (`F01..F11` + future player floors) rendered with `rooms/<id>.webp` at crisp aspect ratio `6:1` and `BrassSignPlate` in the top-right corner (`1 Lobby`, `2 Ice Cream Parlour`, ...).
     - Hovering updates the CallPanel Inspector; clicking plays `chime_0N` (pentatonic scale!), expands an inline Brass Plaque drawer showing `rule`, `summary`, rotating `gossip` speech bubble, synergy links, and a link to `/item/[id]`. Includes a button to `/wiki?slot=floor`.
   - **Section 4 — Guest Roster & Car Clash Lab (`#guests`)**:
     - `ClashLab.tsx`: Left side = interactive `car/wood.png` (3x crisp wooden lift car) holding up to 4 riders (toggleable to 5 via `F24 Fifth Place`) + Luggage toggles (`F21 Cat Basket — calms everyone`, `F20 Egg — +$12 after 7s`). Right side = clickable Rider & Trait roster (`F12..F19` portraits + trait chips).
     - Live simulation readout: shows exact payout per rider, highlights `SPOILT!` clashes in red with reason (*"Jogger (Sweaty) spoils Collector (Fragile): $13 -> -$4"* or *"Film Star (VIP) requires an empty lift: $22 -> -$4"*), shows Chatty friend stack bonuses (`+$5` per other Chatty), and warns about Robber (`-$3 every 2s` unless delivered to `F06 Jail` for `+$12`). Plays `spoilt` / `chat` / `purr` / `tip` SFX on state changes when sound is on.
   - **Section 5 — The Office (`#office`)**:
     - Styled directly like `docs/page/office.png` (`#2c2a42` ledger rows, `#ecc860` active outline, large `$PRICE` in `#7be08a`).
     - Tabbed or grouped preview of **Parts** (`F22..F24`), **Events** (`F25..F28`), **House Rules** (`F29..F30`), **Looks / Sounds / Fixes** (`F31..F33`), each displaying its animated `made` strip (`SpriteStrip.tsx`), rule, and link to `/item/[id]`.
     - `F32 Night Tune` & Lobby music include a compact **Jukebox Preview** button (`Play Lift Tune` / `Play Night Tune` -> lazy-loads `.wav` only on click).
   - **Section 6 — Front Desk (`#desk`)**:
     - `FrontDeskKeypad.tsx`: Exact 3x4 pixel keypad (`1 2 3 / 4 5 6 / 7 8 9 / F 0 <`) + keyboard entry + quick example buttons (`F06`, `F17`, `F21`, `F22`, `F31`).
     - Displays the matched item's riveted `BrassPlaque`, rule, synergy chips, a `COPY CODE` button, and step-by-step reminder (*"In-game: Title -> Front Desk -> type code -> guaranteed from Shift 1"*).
   - **Section 7 — Rooftop (`#suggest`)**:
     - Riveted Blank Brass Plaque (*"This floor is empty — idea by you?"*, matching `core/ui/end.gd`).
     - 5-step visual pipeline (`Post in #suggestions` -> `Logged as No. N` -> `Human approves` -> `Claude builds & tests` -> `Human plays & ships`) + condensed Do / Don't rules + `credit: your name` callout + links to Discord and `/suggest`.

2. **`/wiki` (`src/pages/wiki.astro`)** — Full Searchable Hotel Catalogue:
   - `WikiCatalogue.tsx`: Search bar (matches `id`, `name`, `rule`, `summary`, `want`, `gossip`), Slot filter tabs (`All`, `Floor`, `Rider`, `Luggage`, `Part`, `Event`, `Rule`, `Look`, `Sound`, `Fix` with counts), Trait filter chips, Version selector, Sort selector (`Catalogue Order`, `Price Low-High`, `Price High-Low`, `Name`).
   - Supports URL query params (`?slot=floor&trait=vip&q=jail`) so deep links work cleanly.
   - Floor items render with wide room strip cards; Riders with portrait cards; Office items with animated `made` strips + `$PRICE` tags.

3. **`/item/[id]` (`src/pages/item/[id].astro`)** — Static Generated Brass Dossier Permalink (via `getStaticPaths()`):
   - Breadcrumb (`Hotel / Wiki / {Slot} / No. {id}`).
   - Hero visual: Floor = full-width `rooms/<id>.webp` with `BrassSignPlate` + interactive "Ring Floor Chime" button; Rider = portrait card + trait badge + base pay/spoilt table; Luggage/Part/Event/Rule = enlarged `SpriteStrip` preview; Look (`F31`) = before/after comparison of `rooms/F01.webp` vs `rooms/F31_lobby.webp` + `car/christmas.png`; Sound (`F32`) = Jukebox audio player; Fix (`F33`) = Lobby hard-hat NPC portrait.
   - Official `BrassPlaque` (`No. {id}`, `name`, `summary`, `credit`).
   - Structured Mechanics Card: `rule`, `price`, `version`, `traits`, `easier` (if rule), `calms` (if luggage), `change` multipliers formatted in plain English (`lift.speed x1.4 -> +40% top speed`), `numbers` key-values.
   - **Synergies & Links**: clickable cards for every item in `links` AND reverse-links (items that link TO this item, e.g. `F17 Robber` automatically links back to `F06 Jail`!).
   - **Rider Gossip**: all 3 `gossip` quotes displayed in pixel `SpeechBubble`s.
   - **Origin Wish**: shows `want` (and `leftOut` if present: *"Built small — left out: ..."*).
   - **Front Desk Summon Box**: giant pixel code (`F06`) + `Copy` button + 1-line instructions.
   - Previous / Next item pagination bar + per-item `<title>` and OpenGraph meta tags.

4. **`/guide` (`src/pages/guide.astro`)** — Mechanics & Strategy Field Manual:
   - Controls card (Desktop: `↑/↓` or `W/S`, `Esc/P` pause; Mobile: landscape, hold upper/lower half of screen).
   - Lift Physics & Handling table (exact values from `core/tuning.json` for `heavy`, `standard`, `nimble`, `perfect_px = 3.0`, `catch_px = 3.0` help toggle, Stop Marker toggle).
   - Scoring & Economy breakdown: Base pay by trait, Speed bonus decay (`40 s`), Sweep combo (`+0` to `+5` per delivery without reversing direction), Perfect stop bonus (`+$2` + instant `0.12 s` door snap vs `0.6 s` slow door), Give-up penalty (`-$6`).
   - Complete 7x7 Trait Interaction Matrix (rendered cleanly from `core/traits.json` with exact colors and icons).
   - 5-Shift Run Progression (`$80 / $110 / $130 / $150 / $170`, 75 s each, Draft 1 of 3 floors, Office 1 purchase/visit).
   - Save Codes & Browser Notes (Safari iframe storage caveat from `docs/game.md` & `docs/platform.md`, how to copy/import a save code).

5. **`/suggest` (`src/pages/suggest.astro`)** — Community Guidelines & Suggestion Handbook:
   - Rendered from `src/data/public_texts.json` (`guidelines` + `declines` table + slot taxonomy explaining the 9 slots).
   - Clear "How to write a great wish" guide (1 sentence, fits in 1 of the 9 slots, how `credit: your name` and `credit: none` work, how "built small" works, how deletion/forgetting works).
   - Prominent Discord `#suggestions` CTA button.

6. **`/changelog` (`src/pages/changelog.astro`)** — Release Log:
   - Generated from `src/data/releases.json`: each version displays release date, item count, and clickable brass chips for every item added in that version linking to `/item/[id]`.

7. **`/privacy` (`src/pages/privacy.astro`)** — Official Public Privacy Notice:
   - Clean, permanent, print-friendly page rendering `public_texts.json.privacy` verbatim, plus direct link to itch.io and Discord removal instructions. Intended for direct use in Discord Developer Portal **Privacy Policy URL**.

8. **`/404` (`src/pages/404.astro`)** — Out-of-Service Floor:
   - Fun pixel "Floor Not Found — Lift stopped between floors" screen with link back to Lobby and Front Desk lookup.

---

## 6. Exact Physics & Logic Port Specifications

### A. `src/lib/liftPhysics.ts` (1:1 port of `e:\GameDev\suggestions\core\sim\lift.gd`)
Use a pure TypeScript module with zero DOM dependencies so it can be unit-tested cleanly:
- Constants from `src/data/wiki.json` (`tuning.lift`, `tuning.stop`, `tuning.doors`, `tuning.presets`, `floor_px = 64`).
- State machine: `"MOVING" | "CREEPING" | "OPENING" | "OPEN" | "CLOSING"`.
- Fixed timestep `dt = 1 / 120` (accumulator in `requestAnimationFrame` clamped to `<= 0.05 s`).
- Implement verbatim from `core/sim/lift.gd`:
  - `coastStop()`: `pos + Math.sign(vel) * vel * vel / (2 * coast)`
  - `predictedStop()`: if `state !== "MOVING"` return `nearestFloor()`; if caught return `Math.round(coastStop())`; else clamp to `[-overrun, floors - 1 + overrun]`.
  - `_drive(dt, dir)`: acceleration (`accel`), reverse braking (`brake`), coast drag (`_drag()` with optional `catch_px`), end-buffer clamp (`_ends()`), rest judgment (`_rest()` -> `lastMissPx = (pos - line) * floor_px`, `lastPerfect = Math.abs(lastMissPx) <= perfect_px + catch_px && !again`).
  - `_creep(dt)`: smooth creep to `nearestFloor()` after a missed stop (`creep = 0.55`, `creep_accel = 8.0`).
  - Door transitions: `snap = 0.12 s` on perfect stop, `open = 0.6 s` on miss, `close = 0.14 s` on depart.
- Return typed events array per step (`"stop"`, `"open"`, `"opening"`, `"close"`, `"depart"`, `"bump"`) so `TrainingShaft.tsx` triggers visual flashes, floating `PERFECT` / `4.2 px high` plates, and `AudioController` chimes/door snaps cleanly.

### B. `src/lib/clashCalc.ts` (1:1 port of `e:\GameDev\suggestions\core\sim\traits.gd`)
Pure TypeScript module consuming `wiki.json.traits` and `wiki.json.items`:
- Input: `{ riders: string[], luggage: string[], targetFloor?: string }`.
- Output: per-rider `{ id, name, trait, basePay, friendBonus, spoilt, spoiltBy: string[], finalPay, notes: string[] }`, plus `totalPay`, `warnings: string[]`, `synergies: string[]`.
- Rules to match `traits.gd` & `shift.gd` verbatim:
  - If `"F21"` (Cat Basket, `calms: true`) is active -> `spoilt = false` for everyone, add synergy note `"Miso calms the car — no rides spoilt!"`.
  - Else check `spoils.anybody` (any co-rider spoils `vip`) and `spoils[otherTrait]` (`sweaty` spoils `plain`, `rush`, `fragile`).
  - Count `chatty` co-riders -> `+$5` per other Chatty rider (`per_friend: 5`), plus Gossip (`F16`) bonus note (`+$1 every 2 s` for neighbours).
  - Highlight `F17 Robber` (`-$3 every 2 s` aboard; if `F06 Jail` is selected/mentioned, show `+$12` arrest reward).
  - Highlight `F20 Egg` (`+$12` after 7 s aboard).

### C. `src/lib/audio.ts`
- Singleton `AudioController` backed by Web Audio API (`AudioContext` lazily created on first user gesture).
- Default `enabled = false` until the visitor clicks the `SOUND` toggle (or clicks a Jukebox Play button / explicit "Ring Chime" button). Persist preference in `localStorage` (`fbr_sound`).
- Caches decoded `AudioBuffer`s by sound key so repeated chimes/ticks have zero latency.
- Includes `play(name)` for SFX (`chime_00..chime_10`, `perfect`, `door_snap`, `door_open`, `door_close`, `spoilt`, `tip`, `tick`, `choose`, `start`, `purr`, `peep`, `chat`, `buy`, `bump`) and `toggleTune("tune_lift" | "tune_night")` using a single `<audio>` stream element (looping, paused automatically on `document.visibilitychange` just like `core/audio/sound.gd`!).

---

## 7. Target Repository File Tree (`e:\GameDev\floor-by-request-web`)

```text
floor-by-request-web/
  HANDOFF.md
  README.md
  .gitignore
  package.json
  tsconfig.json
  astro.config.mjs
  vercel.json
  public/
    favicon.svg                # Crisp 16x16 pixel brass elevator icon
    og-cover.png               # Exported from docs/page/cover.png
    robots.txt
    assets/                    # Generated by tools/wiki_export.py
      fonts/monogram.ttf
      made/...
      rooms/*.webp
      riders/*.webp
      screenshots/*.webp
      audio/*.wav
  src/
    data/                      # Generated by tools/wiki_export.py
      wiki.json
      releases.json
      public_texts.json
    lib/
      types.ts
      liftPhysics.ts
      liftPhysics.test.ts
      clashCalc.ts
      clashCalc.test.ts
      audio.ts
      inspectBus.ts            # CustomEvent helper for CallPanel live Inspector
    styles/
      tokens.css
      global.css
      tower.css
    layouts/
      TowerLayout.astro
    components/
      BrassPlaque.astro
      BrassSignPlate.astro
      SpeechBubble.astro
      TraitChip.astro
      PixelFrame.astro
      ShiftLoopStrip.astro
      FooterCredits.astro
    islands/
      CallPanel.tsx
      LobbyDoors.tsx
      TrainingShaft.tsx
      TowerDirectory.tsx
      ClashLab.tsx
      FrontDeskKeypad.tsx
      WikiCatalogue.tsx
      SpriteStrip.tsx
      JukeboxPlayer.tsx
      CopyCodeButton.tsx
      ChimeButton.tsx
    pages/
      index.astro
      wiki.astro
      item/[id].astro
      guide.astro
      suggest.astro
      changelog.astro
      privacy.astro
      404.astro
```

### `vercel.json` & `astro.config.mjs` essentials
- `astro.config.mjs`: `output: "static"`, `integrations: [preact()]`, `site: "https://floor-by-request.vercel.app"` (overridable via `SITE_URL` env var when a custom domain is added).
- `vercel.json`: clean URLs (`"cleanUrls": true`), long-term immutable cache headers for `/assets/*` (`Cache-Control: public, max-age=31536000, immutable`).

---

## 8. Ordered Implementation Plan

Follow these steps strictly in order:

1. **Build & run exporter in `suggestions`**:
   - Create `e:\GameDev\suggestions\tools\wiki_export.py`.
   - Run it against `e:\GameDev\floor-by-request-web`.
   - Visually inspect 2–3 generated room WebPs (`F01.webp`, `F06.webp`, `F31_lobby.webp`) and 2 rider portrait WebPs (`F14.webp`, `F17.webp`) with `read_file` to confirm pixel alignment, zero clipping, and opaque framing.
   - Verify `suggestions` passes `tools/docs.py check` (no unintended edits).
2. **Scaffold Astro + Preact project in `floor-by-request-web`**:
   - Initialize `package.json` (`astro`, `@astrojs/preact`, `preact`, `typescript`, `vitest`, `@astrojs/check`), `tsconfig.json`, `astro.config.mjs`, `vercel.json`, `.gitignore`.
   - Run `npm install`.
3. **Implement core logic & unit tests FIRST**:
   - Build `src/lib/types.ts`, `src/lib/liftPhysics.ts`, `src/lib/clashCalc.ts`, `src/lib/audio.ts`, `src/lib/inspectBus.ts`.
   - Write and run Vitest tests (`liftPhysics.test.ts`: coast stop math, `±3 px` perfect vs miss, overrun clamp, preset differences, no double-perfect on second tap; `clashCalc.test.ts`: VIP alone vs company, Sweaty spoiling Plain/Rush/Fragile, Chatty stacking, Cat Basket calming, Robber notes).
4. **Build pixel design system & `TowerLayout.astro`**:
   - Implement `tokens.css`, `global.css`, `tower.css`, shared `.astro` primitives, `CallPanel.tsx`, `FooterCredits.astro`.
5. **Build all static Wiki & reference pages**:
   - `/wiki` (`WikiCatalogue.tsx`), `/item/[id]`, `/guide`, `/suggest`, `/changelog`, `/privacy`, `/404`.
6. **Build the bespoke interactive `/` Tower Experience**:
   - `LobbyDoors.tsx`, `TrainingShaft.tsx` (Canvas mini-lift + touch + keyboard + presets), `TowerDirectory.tsx`, `ClashLab.tsx`, Office ledger + `JukeboxPlayer.tsx`, `FrontDeskKeypad.tsx`, Rooftop blank plaque.
7. **Verification & visual QA**:
   - Run `npm test`, `npx astro check`, `npm run build`.
   - Inspect built site in a real local browser preview (or headless screenshot pass) at **Desktop (`1280x800`)** and **Mobile (`390x844`)**:
     - Verify `monogram` loads cleanly without blurry anti-aliasing.
     - Verify zero horizontal overflow on mobile.
     - Verify Lobby doors slide smoothly and do not block content.
     - Verify Training Shaft physics responds to both keyboard (`↑/↓`, `W/S`) and pointer/touch press-and-release, landing `PERFECT` and `high/low` stops.
     - Verify Clash Lab calculates `$22 -> -$4` when pairing VIP with anyone and restores full pay when toggling `F21 Cat Basket`.
     - Verify Front Desk keypad typing `F06` displays `No. F06 Jail` brass plaque and links to `/item/F06`.
     - Verify `/wiki`, `/item/F06`, `/item/F31`, `/item/F32`, `/guide`, `/suggest`, `/changelog`, `/privacy` all return HTTP 200 with zero console errors or 404 assets.
   - Verify bundle hygiene: check total size of `public/assets/` (target `< 6 MB` total including lazy `.wav` tunes; initial `/` first-load transfer `< 600 KB`).
8. **Initialize Git & write `README.md`**:
   - `git init`, create clean `.gitignore` (`node_modules/`, `dist/`, `.astro/`, `.vercel/`, `.temp/`).
   - Document local dev, sync command from `../suggestions`, and Vercel/GitHub deployment steps in `README.md`.
   - Do **NOT** push to GitHub until the developer provides the remote URL (ask before pushing or connecting Vercel).

---

## 9. Recurring Sync Workflow (After Every Future Game Release)

Whenever a new game version ships in `e:\GameDev\suggestions` (e.g., `0.2`, `0.3` with player suggestions):
1. From `e:\GameDev\suggestions`, run `tools/wiki_export.py --out ../floor-by-request-web` (add `--include-credits` after reviewing approved player credits).
2. In `e:\GameDev\floor-by-request-web`, inspect `git diff src/data/`, run `npm run build`, commit, and `git push`.
3. Vercel automatically builds and deploys the updated wiki, new floor strips, new Front Desk codes, and updated changelog in ~20 seconds.
