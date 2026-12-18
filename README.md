# Fossil Safari (0.2.2)

An original creature-collecting RPG about real prehistoric life, set in the Strata Isles.
Phaser 4 + TypeScript + Vite, packaged with Capacitor (Android/iOS) and Tauri (desktop).

## What is in the game
- 150 real prehistoric species on 9 era islands, from the Cambrian seas to the Ice Age steppe, each with three growth stages, its own ability and a signature move.
- Home island: Professor Calder's Field Station, starter choice (Allosaurus, Stegosaurus, Camarasaurus), the rival battle, Marrow Creek, Ranger Camp and the Morrison Trail.
- The rift ferry at the trail dock sails to 8 more islands, each with a camp (heal and Outfitter Post), three habitats, three trainers and locals to talk to.
- Battles, Amber Capsule captures, levelling, the Field Journal with sources and "Contested" tags, Bag, island map, a pause menu with save, load and options (including text size), keyboard, gamepad, mouse and touch.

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
