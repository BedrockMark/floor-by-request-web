# Rooms beyond the lobby

Give each page a job in the same hotel. A visitor sees Jail from the lift, looks up the Robber and takes a code to the game. Make that journey work first. The room ideas below are design proposals. Keep the player outcomes if a layout needs to change.

## Done when

Every route below works on a phone and with a keyboard. On a 390 × 844 screen, a visitor can see a search field and a real Wiki result together. A trainee can see the destination and both hold buttons together. A player can follow a room to a working Front Desk code and return to the same search.

## Keep the lobby in sight

- **Ruled** by the player brief. The lobby runs itself with random guests and the game's lift physics. It starts moving on entry. Keep pause available. Give the visitor the controls in Practice.
- Use `src/islands/Lobby.tsx`, `src/styles/lobby.css` and `public/lobby-wordmark.svg` as visual references. Keep the evening sky at the edges. Carry the bell, warm brass, cream lettering and visible focus ring inside. Let a single object set the scale of each room.
- Reserve Monogram for short signs, floor numbers and prices. Set prose in the lobby's plain face at 16–18 px. Aim for 60–70 characters per line. Give the eye a clear path from the art to a verb. Remove repeated titles, nested frames, engineering copy and rows of equal buttons.
- Use the English game text and exported art through `src/lib/wikiData.ts`. Keep names, jokes, amounts, relationships and credits in their existing data sources. Follow [the asset and privacy rules](../../README.md#asset-licensing--privacy-boundaries). This redesign needs no game export.
- Keep static Astro pages and real links. Hydrate the interactive parts with Preact. Preserve the five destinations and old hash links in `src/lib/navigation.ts`. Retain canonical links, sharing images, credits and the public privacy link.

## 1. Find a room and take its code

- [ ] **Next session** — Start with `/wiki?q=Jail` → `/item/F06` → `/front-desk?code=F06`. Capture this path on a phone before editing. Compare it with the lobby. Introduce the compact bell navigation through `TowerLayout.astro`, `SiteNav.tsx` and `FooterCredits.astro`. Scope page styles so unfinished rooms stay usable.
- [ ] **Next session** — Turn `WikiCatalogue.tsx` into a hotel register. Put search at the top. Open straight onto illustrated entries. Use wide room strips for floors, portraits beside names for guests, and luggage tags for lost property. Let the code sit at the right edge of each entry. On phones, fold secondary filters behind one control that reports active filters. Keep sort, pagination, clear and empty states. Round-trip `q`, `slot`, `trait`, `version`, `page` and `view=all` through reload and Back.
- [ ] **Next session** — In `src/pages/item/[id].astro`, make the room art the first spread. Hang one brass plaque beside it. For Jail, lead with “Free rooms with a view. Of bars.” Follow with the rule and a link to the Robber (F17). Use the item's actual fields. Put detailed numbers and history lower down. Keep approved credit, previous/next and code copying. Check F31, F32 and F33 for items that need different media or text alone.
- [ ] **Next session** — Set `FrontDeskKeypad.tsx` on a counter. A successful lookup prints a short ticket with the item, code, copy action and where to enter it in the game. Fit the result beside the keys or just above them on a phone. Make empty, unknown and clipboard-denied states recoverable. Verify typing, paste, touch and backspace. A lookup only previews the item.

**Check the path** by following the three links, copying F06, going back twice and clearing search. Open the item in a new tab. Confirm that its name, rule and code can be read before hydration.

## 2. Explore the building and learn to drive

- [ ] **Site implementer** — Stack the room strips into one continuous cutaway on `/floors` in `TowerDirectory.tsx`. Let a small shaft indicator follow the nearest floor as the page scrolls naturally. Select a room to show one line of gossip, its rule and the Wiki link. Keep the selected strip visible above its note on mobile. A chime needs a deliberate selection and enabled sound. Keep floor position separate from item ID. Jail is stop 4 in the lobby demo and its code is F06.
- [ ] **Site implementer** — Make `/training` a working lift panel. Put the guest's number beside the destination line. Show the gap after a stop in plain language. Keep assists and presets within reach below the controls. Reuse `TrainingShaft.tsx` and `src/lib/liftPhysics.ts`. Test W/S, focused arrows, touch release outside the button, interruption and the ±3 px boundary.
- [ ] **Site implementer** — Open `/clash` on the occupied car. Tap a portrait to change the company. Highlight whose fare changed and print the reason on a single receipt. Use `ClashLab.tsx` and `src/lib/clashCalc.ts`. Compare VIP + Company with and without Cat Basket (F21). Check a full car and explain how to free a place.
- [ ] **Site implementer** — Give `/guide` the pace of an operator's pocket manual. Pair the first annotated stop with a direct link to Practice. Follow with one worked fare and the trait matrix. Keep table headers readable on narrow screens. Preserve `?section=controls`, `scoring` and `saves`.

## 3. Give players a place in the hotel

- [ ] **Site implementer** — Build `/office` around a maintenance bench. Selecting a look changes the preview. Parts show their effects next to the lift. File luggage, events, rules and fixes by name. Keep `OfficeShowcase.tsx` and `JukeboxPlayer.tsx`. Start music only on explicit play. Keep stop in reach while browsing.
- [ ] **Site implementer** — Continue the lobby's empty rooftop sign on `/suggest`. Let visitors try a short name and see it mounted on the roof. Keep the draft in page memory. Keep it out of URLs, logs and outbound links. Show a shipped example using public data. Explain review before the Discord link. Preserve the guidelines, declines and `?section=pitch`, `slots` and `rules`.
- [ ] **Site implementer** — Set `/changelog` as a night clerk's log, with dates in the margin and links to changed items from release data. Keep `/privacy` a quiet, directly readable page with the full `publicTexts.privacy` text. Give the 404 a wrong-floor sign and a clear way back to the lobby.

## Check each group before moving on

Run `npm run verify`, then `npm run preview`. Compare the same states at 320 × 568, 390 × 844, 844 × 390 and 1366 × 768. Check for clipped labels, trapped scrolling and page overflow. Test Tab, Escape, focus return, Back and direct links. Check the reading paths without JavaScript. Keep extra movement optional under reduced motion. Confirm silence on a fresh visit and that the lobby still pauses and resumes.
