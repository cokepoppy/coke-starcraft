# StarCraft: Brood War replica

Local continuation workspace for the browser replica. The current baseline is the exact latest Gemini Canvas export, **v329**, downloaded on 2026-12-05.

## Run

Run `python3 -m http.server 4173` from this directory, then open `http://127.0.0.1:4173/`. There is no build step. The exact Gemini v329 export is preserved at `baseline/v329.html`; the working page loads `src/styles.css` and `src/game.js`. Use the in-game local asset loader to import files from `assets/community-voices` when testing community voice clips.

## Baseline provenance

- Source: Gemini Canvas export `starcraft_brood_war_1998_v329.html`
- Downloaded: 2026-12-05 18:40 Asia/Shanghai
- Size: 1,008,616 bytes
- SHA-256: `d9a83bd7e01d9ad919c4fda06f41570f068b7ef429ebc2b6f7a458fc5d25e182`
- v329 contains edge-scroll diagnostics (`#edge-diag`, `window.__SC_EDGE_DIAG__`), but the real Chrome host test still needs to be completed.

## Scope and fidelity status

This is a research/personal-use replica project. v329 is a functional baseline, not a verified 90% or pixel-perfect reproduction. The original Blizzard soundtrack, sound effects, unit voice files, and sprite assets are not included. Community voice clips are supplemental test data only; see `assets/community-voices/README.md` for provenance/license notes. Do not label community clips as Blizzard originals.

## Working rules

- Test the actual browser page after each code change, including a visible interaction smoke test; syntax checks alone do not establish that the game works.
- Keep `index.html` as the canonical app entrypoint and `baseline/v329.html` as the immutable recovery snapshot. Test visible game interactions after each code change.
- Record each source asset, license, and accepted use in `assets/ASSET_PROVENANCE.md` before integrating it.

See [`docs-architecture.md`](docs-architecture.md) for why the file split is incremental and [`docs/progress.md`](docs/progress.md) for observed tests and remaining fidelity work.
