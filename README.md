# Fossil Safari (0.7.5)

An original creature-collecting RPG about real prehistoric life, set in the Strata Isles.
Phaser 4 + TypeScript + Vite, packaged with Capacitor (Android/iOS) and Tauri (desktop).

## What is in the game
- 150 real, well known organisms: famous living animals, prehistoric and Ice Age animals, plants and fungi (everyday name large, scientific name under it), each with its own ability, moves, three evolving growth stages and a Field Journal entry.
- A story in 12 Strata Trials across 9 era islands, from the Cambrian seas to the Ice Age. Winding trails, trail trainers, Trial Gates, Wardens, Seals and a ferry that opens island by island.
- Pixel art, drawn by code (painted smooth at 4x, then reduced to hard pixels by `scripts/art/pixel.ts`); lo-fi music while roaming and phonk in battles, generated in code.
- Mouse, keyboard and touch. Pause menu with save, load and options. Text that scales and fits.
- `npx tsx scripts/sim-balance.ts 100` prints the battle balance report.

## Run it
```
npm install
npm run dev        # http://localhost:5173
npm test           # damage, type chart, catch odds, saves, validator, roster and ability checks
npm run build      # validates content first; fails on bad JSON
```
Controls: arrows/WASD move, Z/Enter = A, X/Backspace = B, Esc = menu. Mouse: click any option to choose it, click Back or right-click to go back, wheel to scroll lists, click the ground to walk and people to talk. On phones, the on-screen pad appears.

## Regenerate content
- `npm run content`: rebuilds content/*.json from the roster in scripts/content (run before art and maps).
- `npm run art`: all PNGs in public/assets and public/icons are drawn by code.
- `npm run maps`: rebuilds the Tiled-compatible maps in public/maps (open them in Tiled to inspect).
- `npm run validate`: checks content/*.json against content/schemas and cross-references.

## Packaging
- **Android**: `npm run android` (needs Android Studio / the Android SDK, and Node 24+ for the Capacitor 9 CLI). The `android/` project is generated and includes app icons.
- **iOS**: on a Mac, `npx cap add ios`, then `npx cap open ios`.
- **Desktop**: `npm run desktop` for a window, `npm run desktop:build` for installers. A Linux .deb was built and bundled here.

## Layout
- `content/`: all game data as JSON, with JSON Schemas in `content/schemas/`.
- `src/core/`: pure, tested logic (damage, types, catch, creatures, battle, saves, validation).
- `src/scenes/`: Boot, Title, NewGame, Overworld, Battle, Menu.
- `src/ui`, `src/world`, `src/audio`, `src/platform`: UI kit, sprite keys, generative lo-fi and phonk music, storage.
- `scripts/`: art, map and validation build scripts.

See DECISIONS.md for choices the brief left open and CREDITS.md for licences.
