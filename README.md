# StarCraft: Brood War replica

Local continuation workspace for the browser replica. The immutable recovery baseline is the freshly re-downloaded Gemini Canvas **v329** export. The active iteration is Gemini **local-367**, based on the Codex-reviewed local-366 package. The project remains incomplete: original Blizzard audio and sprite assets are not included, and host Chrome interaction is still unverified.

## Run

Run `python3 -m http.server 4173` from this directory, then open `http://127.0.0.1:4173/`. There is no build step. The exact Gemini v329 export is preserved at `baseline/v329.html`; the local working page loads `src/styles.css` and `src/game.js`. The local-330 iteration introduced classic 17-row GRP direction mirroring, FPS-based local sprite playback, directional sprite preview controls, and a localhost-only loader for manifest-listed community voice packs under the ignored `assets/community-voices/` directory. That historical iteration was local Codex work, not a downloaded Gemini v330 export. Later changes and their verification are recorded in `docs/progress.md`; the voice-pack loader does not add original music or combat sound effects.

## Baseline provenance

- Source: Gemini Canvas export `starcraft_brood_war_1998_v329.html`
- Downloaded: 2026-12-05 18:40 Asia/Shanghai
- Size: 1,008,616 bytes
- SHA-256: `d9a83bd7e01d9ad919c4fda06f41570f068b7ef429ebc2b6f7a458fc5d25e182`
- v329 contains edge-scroll diagnostics (`#edge-diag`, `window.__SC_EDGE_DIAG__`). This project now tests the standalone local page only; Gemini-hosted checks are out of scope.

## Scope and fidelity status

This is a research/personal-use replica project. v329 is a functional baseline, not a verified 90% or pixel-perfect reproduction. The original Blizzard soundtrack, sound effects, unit voice files, and sprite assets are not included. Community voice clips are supplemental test data only; see `assets/community-voices/README.md` for provenance/license notes. Do not label community clips as Blizzard originals.

## Working rules

- Test the actual local Chrome page after each code change, including a visible interaction smoke test; syntax checks alone do not establish that the game works. When source art is unavailable, distinguish code-path checks from animation fidelity verification.
- Keep `index.html` as the canonical app entrypoint and `baseline/v329.html` as the immutable recovery snapshot. Test visible game interactions after each code change.
- Record each source asset, license, and accepted use in `assets/ASSET_PROVENANCE.md` before integrating it.

See [`docs-architecture.md`](docs-architecture.md) for why the file split is incremental and [`docs/progress.md`](docs/progress.md) for observed tests and remaining fidelity work.
