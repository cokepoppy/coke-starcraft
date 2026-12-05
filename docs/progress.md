# Progress and verification ledger

## 2026-12-05 — v329 downloaded, imported and smoke-tested

- Re-downloaded the code from the currently open Gemini Canvas (`v329`, Chrome marked the new `starcraft_brood_war_1998_v329 (1).html` download complete at 19:02). Its SHA-256 is `d9a83bd7e01d9ad919c4fda06f41570f068b7ef429ebc2b6f7a458fc5d25e182`, byte-identical to the existing v329 baseline; the Canvas had not advanced to a newer version. Copied this fresh download to `baseline/v329.html`.
- Working copy is split across `index.html`, `src/styles.css`, and `src/game.js`; these files were extracted from the same v329 HTML baseline.
- v329 starts in Chrome on `http://127.0.0.1:4173/`, opens the start menu, and launches Free Practice with the HUD visible.
- Inline JavaScript syntax check passed before the CSS/JS extraction.
- Edge-scroll toggle was on. With the cursor placed at each playable viewport edge, the visible `#edge-diag` changed to `EDGE[R]`, `EDGE[B]`, `EDGE[L]`, and `EDGE[T]`; camera coordinates changed in each direction. The center of the map did not show an edge diagnostic. The top edge only triggered in the narrow strip at the very top of the map viewport. This confirms edge scrolling in the standalone local page; the Gemini-hosted iframe still needs an unambiguous host-side pointer test.
- Gemini-hosted v329 accepted the community CESP folder and reports 112 community segments across 6/49 core slots. The status explicitly labels them CC-BY-NC and not Blizzard-authorized. Terran/Protoss/Zerg BGM and battle SFX remain placeholders; this does not satisfy original-audio fidelity.
- One SCV voice preview was started from the community pool. We did not claim speaker-level quality verification.
- No source-matched unit walk, firing, death, or portrait animation comparison has been run yet.

## Remaining fidelity work

1. Recheck map-edge scrolling and input at local Chrome viewport sizes; do not use the Gemini-hosted Canvas as a work target.
2. Obtain lawful local source assets for original music, SFX, voices, and sprites; keep community voice packs clearly labeled as supplemental test material.
3. Build an animation inventory by unit/action (idle, walk directions, attack, hit, death, construction) and validate timing/anchors against identified reference footage.
4. Add repeatable gameplay/browser checks before deeper JavaScript module extraction.

## 2026-12-05 — working-file extraction check

- Separated the working page into `index.html`, `src/styles.css`, and `src/game.js`; original v329 remains byte-identical in `baseline/v329.html`.
- `node --check src/game.js` passed. The local HTTP server returned 200 for the page, JavaScript, and stylesheet.
- The restructured page launched Free Practice and showed the game HUD. Right-edge interaction still produced `EDGE[R] CAM(131,1216)` with the cursor at the edge.
- The local audio pack directory is ignored by the project Git repository to avoid accidentally committing or distributing the personal-use audio files. Provenance remains recorded in `assets/ASSET_PROVENANCE.md`.
- UI-version inconsistency found: Canvas/page title says v329, while the start-menu banner inside the app still labels itself v254.

## 2026-12-05 — local-330 animation pipeline iteration

- Kept `baseline/v329.html` unchanged. The local working copy now separates the entry page, styles, and game code; this iteration is local Codex work, not a Gemini export.
- Added a 17-row sprite direction resolver using rows 0–16 for north through south and mirrored rows 15–1 for the opposite half-turn. Added file-name inference for tagged 17-direction sprite sheets, FPS-based walk/idle/attack/death frame selection, a direction preview control, and attack playback that can continue for the attack clip's configured frame-count/FPS duration after recoil ends.
- Verification: `node --check src/game.js`, `git diff --check`, and local HTTP `HEAD /` passed. In Chrome, Free Practice was relaunched three times; each showed the practice message, MENU, and resource HUD, with no console errors or warnings. The game screenshot showed the command center, workers, and map at the home camera.
- A source-extracted resolver check passed 74 assertions covering all 32 directions, cardinal rows, mirroring, and prior 8/16-row behavior. This is logic coverage only; no source-matched unit animation was visually verified.
- Added a localhost-only one-click loader for manifest-listed community voice files in the ignored workspace asset folder. It loaded 112 unique MP3 files as 121 voice-pool assignments (shared clips are mapped to each listed category), skipped 0, and covered 6/49 core audio slots. The UI records CC-BY-NC-4.0 and labels the packs as non-Blizzard. Reload restored 121 IndexedDB records; loading again stayed at 121. A SCV preview click ran without console errors.
- Chrome displayed the updated local title. Original sprites, soundtrack, and combat SFX remain absent. The synthetic 17-row PNG fixture is outside the repository at `/tmp/cokestarcraft-animation-fixture/marine_walk_17dir.png`; the browser extension still blocks injecting it through the file chooser. Therefore local sprite import and the direction preview remain unverified in actual Chrome.
- The visible asset panel reports the original audio as incomplete and original sprite assets as 0/68 entities and 0/272 animation states. No substitute audio or art is described as original.

## 2026-12-05 — edge-scroll false-trigger fix

- Replaced the guessed `viewH - 135`/missing `#hud-bottom` edge with the measured top of the real `#console-shell`, so the lower command console is outside the map's scrollable area.
- Reduced edge zones from 36 px to 14 px. Scrolling starts after the pointer rests at an edge for 120 ms, then stays smooth while that edge remains active; interactive HUD controls suppress it. Speed uses real frame time, independent of game speed.
- Camera vertical limits, minimap viewport height, hover targeting, and placement previews now use the visible map height. Direction keys, wheel, and middle-button drag remain available.
- Verification: `node --check src/game.js` and `git diff --check` pass. Sixteen source-extracted assertions cover the real console boundary, control exclusion, four edges and corners, camera limit, initial dwell, smooth continued scroll, and reset on leaving the edge; the updated script is served by the local HTTP server. Chrome reloaded the local page and launched Free Practice with the HUD visible. Native pointer coordinates did not yield a reliable edge-pan end-to-end check, so that interaction remains unverified in Chrome.
