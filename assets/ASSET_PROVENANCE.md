# Asset provenance ledger

| Asset | Origin | License / permitted use | Role | Status |
|---|---|---|---|---|
| Community voice pack files | User-downloaded `StarCraftCommunityVoices` directory | Each loaded CESP manifest declares CC-BY-NC-4.0; preserve all bundled notices and per-pack attribution; personal testing only | Supplemental unit voice pools; not original BGM/combat SFX and not a complete Blizzard audio set | Present under ignored `assets/community-voices/`; loaded through the localhost-only app loader and verified in Chrome for decode, playback action, IndexedDB restore, and idempotent reload |
| Blizzard original music, SFX, voices, sprites | Not present in the workspace | Not acquired | Fidelity target | Missing / unverified |
