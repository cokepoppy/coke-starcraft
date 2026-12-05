# Progress and verification ledger

## 2026-12-05 — v329 imported and smoke-tested

- Exact latest Gemini Canvas export was downloaded as `starcraft_brood_war_1998_v329.html` and copied to `index.html`; SHA-256: `d9a83bd7e01d9ad919c4fda06f41570f068b7ef429ebc2b6f7a458fc5d25e182`.
- v329 starts in Chrome on `http://127.0.0.1:4173/`, opens the start menu, and launches Free Practice with the HUD visible.
- Inline JavaScript syntax check passed before the CSS/JS extraction.
- Edge-scroll toggle was on. With the cursor placed at each playable viewport edge, the visible `#edge-diag` changed to `EDGE[R]`, `EDGE[B]`, `EDGE[L]`, and `EDGE[T]`; camera coordinates changed in each direction. The center of the map did not show an edge diagnostic. The top edge only triggered in the narrow strip at the very top of the map viewport. This confirms edge scrolling in the standalone local page; the Gemini-hosted iframe still needs an unambiguous host-side pointer test.
- Gemini-hosted v329 accepted the community CESP folder and reports 112 community segments across 6/49 core slots. The status explicitly labels them CC-BY-NC and not Blizzard-authorized. Terran/Protoss/Zerg BGM and battle SFX remain placeholders; this does not satisfy original-audio fidelity.
- One SCV voice preview was started from the community pool. We did not claim speaker-level quality verification.
- No source-matched unit walk, firing, death, or portrait animation comparison has been run yet.

## Remaining fidelity work

1. Verify and fix map-edge input in the Gemini-hosted Canvas and at common viewport sizes.
2. Obtain lawful local source assets for original music, SFX, voices, and sprites; keep community voice packs clearly labeled as supplemental test material.
3. Build an animation inventory by unit/action (idle, walk directions, attack, hit, death, construction) and validate timing/anchors against identified reference footage.
4. Add repeatable gameplay/browser checks before deeper JavaScript module extraction.

## 2026-12-05 — working-file extraction check

- Separated the working page into `index.html`, `src/styles.css`, and `src/game.js`; original v329 remains byte-identical in `baseline/v329.html`.
- `node --check src/game.js` passed. The local HTTP server returned 200 for the page, JavaScript, and stylesheet.
- The restructured page launched Free Practice and showed the game HUD. Right-edge interaction still produced `EDGE[R] CAM(131,1216)` with the cursor at the edge.
- The local audio pack directory is ignored by the project Git repository to avoid accidentally committing or distributing the personal-use audio files. Provenance remains recorded in `assets/ASSET_PROVENANCE.md`.
- UI-version inconsistency found: Canvas/page title says v329, while the start-menu banner inside the app still labels itself v254.
