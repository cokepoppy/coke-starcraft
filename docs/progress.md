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

## 2026-12-05 — outer-viewport edge-scroll & console-button conflict fix (from 0703f67)

- Based strictly on commit `0703f67235327d06e303b6226be03acf086816f3` (`CokeStarCraft-main-0703f67.zip`, `baseline/v329.html` preserved untouched).
- Removed the false downward edge-scroll strip above `#console-shell` (`sy >= mapH - 14`) and the artificial 120 ms dwell delay that stalled edge scrolling when steering along an edge.
- Moved downward edge-scrolling strictly to the outer bottom bezel of the game viewport (`sy >= viewH - 10`), while suppressing edge-scroll over `#cmd-panel`, `.cmd-btn`, `#minimap-frame`, `#info-panel`, `#portrait-col`, top HUD buttons, modals, pause, and focused inputs.
- Kept smooth continuous horizontal, vertical, and `Math.SQRT1_2`-normalized diagonal scrolling (`760 px/s` real frame-time speed with 50 ms gentle ramp).
- Verification: `node --check src/game.js` and 3x Node `vm` simulation tests pass (labeled strictly as simulation); real host Chrome visual verification remains pending in the user's host browser because this headless MicroVM has no display/DBus.

## 2026-12-05 — local-331 responsive bottom bezel, DPR/minimap diagnostic & banner fix

- Fixed start-menu banner inconsistency (`v254` / "完整复刻版" → `local-331（原版音画待本机导入）`).
- Refined outermost 6 px bottom bezel guard so bottom-edge and bottom-corner scrolling stay responsive even under narrow `@media (max-width: 720px)` layouts while `.cmd-btn`, `#minimap-canvas`, and all clickable controls remain strictly protected from accidental scrolling.
- Extended `#edge-diag` and `window.__SC_EDGE_DIAG__` with `rectW`, `rectH`, `dpr`, and `minimapBox` (`x, y, w, h`), plus `Ctrl+Shift+D` persistent diagnostic toggle for unambiguous Chrome screenshot verification.

## 2026-12-05 — local-332 live host edge-scroll diagnostic panel & synthetic PointerEvent self-test

- Added `#btn-edge-diag-toggle` (`🔍滚屏诊断`, also `Ctrl+Shift+D`) and `#edge-diag-panel` displaying live `CanvasRect`, `View`, `Scale`, `DPR`, `ConsoleTop(mapViewH)`, `Cam/Max`, `MinimapBox`, `BlockedBy`, and `LastPtr` (`type` + `isTrusted` + hit element).
- Added `🎯 居中镜头` (centers camera so all 4 directions have scroll headroom, avoiding the initial `camX=0` left-edge clamp confusion) and `▶ 页内合成PointerEvent自检` (explicitly labeled as synthetic in-page `PointerEvent`, NEVER hardware hover, testing all 4 edges, 4 corners, map interior, above-console, `.cmd-btn`, and paused state against real Chrome DOM rects and `elementFromPoint`).
- Excluded `#edge-diag-panel` from edge-scroll hit targets so hovering the diagnostic overlay never triggers scroll.

## 2026-12-05 — local-333 pointerdown/viewport sync fix & trusted-hover tracker

- Fixed real bug exposed by local-332 diagnostics: `pointerdown` wrote `G.mouseScreen` without calling `updatePointerScreenCoords`, leaving `G.mouseInViewport=false` (`BlockedBy: outside-viewport`) and stale `G.lastPointerInfo` from prior synthetic runs.
- Restored `G.lastPointerInfo` after `runEdgeScrollSyntheticCheck()` so synthetic PointerEvent self-tests never pollute live pointer diagnostics; unified `client` and `scr` readout sources.
- Added `#edge-diag-trusted` real-time hardware-hover verifier inside `#edge-diag-panel` that strictly counts only `isTrusted===true && buttons===0` `pointermove`/`mousemove` events across 8 directions (L/R/T/B/TL/TR/BL/BR) and bottom-console zero-drift, keeping synthetic 12/12 checks clearly separated from physical hover acceptance.

## 2026-12-05 — local-334 animation state-machine & sprite precedence fixes

- Fixed `ART_SHEET` lookup precedence for `darktemplar` and `dropship` so importing `zealot` or `battlecruiser` sheets never hijacks `darktemplar`/`dropship` local sheets, and disabled the `0.68` fallback scale when `dropship` has its own local sheet.
- Suppressed procedural `bob`, `rkX`/`rkY` recoil kick, and `dirOffY` offsets when a real multi-frame local sprite sheet (`frames >= 2`) is active, preventing artificial jitter on extracted `.grp` walk/attack strips.
- Tracked real per-tick displacement (`movedThisTick`) in `moveTowards` so stationary units in `gather`/`attackMove` stop playing `walk` frames when not moving.
- Added `getUnitAnimationInventory()` across all 68 entity/VFX slots × 4 states (`unloaded_procedural_approx` vs `loaded_local_sheet`, `anchorVerified: false`) exported inside `getLocalAssetAuditReport()`.
- Edge-scroll physical hover (`isTrusted=true & buttons=0`) remains explicitly UNVERIFIED in host Chrome until captured with physical hardware pointer.

## 2026-12-05 — local-335 HUD, production queue, refund & multi-building training consistency

- Added `BUILDING_TRAINS` guard and Stasis check in `queueUnitTraining()` so mixed multi-selection (e.g., Command Center + Barracks) can never enqueue a Marine into a Command Center.
- Synced `updateTopHud()` immediately on unit training enqueue and queue cancellation (100% mineral/gas refund + supply + resource bar update on the same frame).
- Extended `updateTopHud()` live refresh key to include minerals/gas/supply/larva/research so command-card buttons (`makeTrainCmd` / build commands) update immediately during the game loop when workers drop off resources or larva spawns; reflected 5/5 queue-full and Stasis state in `makeTrainCmd`, and fixed garbled `aria-label` text in `#queue-slots`.
- Real host Chrome verification (Codex, strictly for `local-335` only — does NOT certify `local-336` or `local-337`): `local-335` Canvas Free Practice launched; SCV training deducted minerals `900 → 850` and displayed the active training queue; clicking cancel refunded minerals `850 → 900` and supply `8/18 → 7/18`.
- Physical edge-scroll hover (`isTrusted=true & buttons=0`) remains explicitly UNVERIFIED in host Chrome; original Blizzard media assets remain incomplete.

## 2026-12-05 — local-336 building construction cancel (75% floor) & Tab subgroup consistency

- Verified StarCraft: Brood War building cancellation rule via Liquipedia / BWAPI (`Math.floor(cost * 0.75)` mineral/gas refund; Zerg recovers Drone; Terran frees SCV).
- Updated building cancel to use `Math.floor(cost * 0.75)`, release constructing SCVs with cleared waypoints/targets, purge cancelled building IDs from `G.controlGroups[1..9]`, reset `G.cmdMode`/`G.buildSubMenu`/`G.pendingBuild`, update top HUD & portrait immediately, and fix `退还还` typo.
- Updated `Tab` subgroup switching to sync `G.activeSubType`, reset stale `G.buildSubMenu`/`G.cmdMode`/`G.pendingBuild`, and re-render portrait & command card so hotkeys (e.g. `KeyM`) target the active subgroup consistently.
- Physical edge-scroll hover (`isTrusted=true & buttons=0`) remains explicitly UNVERIFIED in host Chrome; original Blizzard media assets remain incomplete.

## 2026-12-05 — local-337 Terran building burn-down (<33% HP, 1.875 HP/s), repair exclusivity & multi-grid Shift/Ctrl filtering

- Verified StarCraft: Brood War rules via Liquipedia (`Terran_Building_Statistics`: damaged Terran buildings below 33% HP burn at `20/256 HP/frame = 1.875 HP/s`; `Micromanagement`: buildings under construction cannot be repaired until construction completes).
- Replaced the prior `0.34` threshold and `6.5 HP/s` burn rate with `TERRAN_BURN_THRESHOLD = 0.33` and `TERRAN_BURN_DPS = 1.875` inside `updateTerranBuildingBurn(b, dt)`, also applying burn-down to lifted Terran buildings and tracking `b.burning` while excluding Protoss/Zerg, `underConstruction`, and Stasis buildings.
- Closed the SCV `updateUnit` repair execution loophole by rejecting `tgt.underConstruction`, `tgt.def.protoss`, and `tgt.def.zerg` targets (clearing `state='idle'` and `targetId=null` with zero mineral spend), and clearing `tgt.burning` as soon as repair lifts HP to `>= 33%`.
- Fixed `#multi-grid` portrait cell `Shift+click`, `Ctrl+click`, `Shift+Ctrl+click`, and single-click handlers to prune dead IDs, sync `G.activeSubType` to the new lead entity, clear stale `G.buildSubMenu`/`G.cmdMode`/`G.pendingBuild`, and re-render both command card and portrait.
- Real host Chrome verification for `local-336` and `local-337` (including physical edge-scroll hover `isTrusted=true & buttons=0`) remains explicitly UNVERIFIED; original Blizzard BGM/SFX/voices/`.grp`/`.smk` assets remain unloaded/incomplete.

## 2026-12-05 — local-338 CESP community voice pack provenance, unit voice pools & anti-misclassification

- Audited `StarCraftCommunityVoices-for-Gemini-20261205.zip` (SHA-256 `03658dfb9d77af9e18e68eb0633f75ae86ee437558b0a1cb389d8dfe16815828`): 8 PeonPing/og-packs CESP packs (`sc_battlecruiser`, `sc_firebat`, `sc_kerrigan`, `sc_medic`, `sc_scv`, `sc_tank`, `sc_terran`, `sc_vessel`), 116 MP3 files (112 unique manifest-referenced + 4 unreferenced files in `sc_terran/sounds/`: `DoneAndDone.mp3`, `IReadYou.mp3`, `OrdersCapn.mp3`, `OrdersReceived.mp3`), each declaring `CC-BY-NC-4.0` with per-pack author attribution; recorded full provenance in `assets/ASSET_PROVENANCE.md` for non-commercial testing only (not Blizzard original audio; zero BGM/combat SFX).
- Fixed `importLocalAssetBatch` & `parseCespOrAudioManifest`: merged multi-pack manifest maps without overwriting duplicate basenames, tracked CESP pack directories (`cespPackDirs`) + path inference (`inferCommunityVoicePackFromPath`), routed all 116 MP3s (including `Absolutely.mp3` and `IReadYou.mp3` both with and without manifests) strictly to `voice_*` unit/community pools, and added a hard guard in `SFX.loadLocalAudioFile` rejecting any CESP source from entering `bgm_*` or combat/UI SFX (`ready`, etc.) slots.
- Preserved per-pack `manifestLicense` (`CC-BY-NC-4.0`) and `manifestAuthor` across live provenance and IndexedDB persistence without clearing or resetting existing IndexedDB voice caches.
- Wired `SFX.playUnitVoice` to fall back to `voice_community_kerrigan*` (Ghost) and `voice_community_terran*` (Terran units lacking a unit-specific pack) and fixed `SFX.playCustom` zero-volume (`sfxVol=0` / `masterVol=0`) muting.
- Real host Chrome verification for `local-336`, `local-337`, and `local-338` (including physical edge-scroll hover `isTrusted=true & buttons=0`) remains explicitly UNVERIFIED; original Blizzard BGM, weapon/UI SFX, 41 original unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-339 strict map-viewport edge scrolling & zero console-conflict fix

- Root-caused the remaining bottom-console camera drift: `local-338` allowed `sy >= viewH - 10` (inside `#console-shell`) and dropped `#cmd-panel`/`#info-panel`/`#minimap-frame`/`#portrait-col` on the bottom 6 px lip (`onOuterBottomLip`), and did not include `#console-shell`, `#cg-tabs`, or `#top-bar` in the HUD block selector.
- Confined `getEdgeScrollCandidate(mapH)` strictly to the effective playable map viewport (`0 <= sy < mapH`) with full HUD/console/modal exclusion (`EDGE_HUD_BLOCK_SELECTOR`) and ZERO `onOuterBottomLip` bypass, so moving or clicking anywhere in `#console-shell`, `#cmd-panel`, `#info-panel`, `#minimap-frame`, `#top-bar`, `#top-left-bar`, `#cg-tabs`, or modals never scrolls the camera.
- Added a `140 ms` anti-pass-through dwell (`EDGE_SCROLL_BOTTOM_DWELL_MS`) on the bottom map-edge strip (`mapH - 12 <= sy < mapH`) so sweeping the pointer downward from the map into build/train buttons causes zero camera drift, while deliberate hold scrolls smoothly downward and diagonally (`Math.SQRT1_2`) with immediate `[0, maxCam]` clamping.
- Hardened pointer-leave (`mouseleave`, `pointerleave`, `pointercancel`, `blur`, `visibilitychange`), `fullscreenchange` camera clamping, and immediate `G.miniDragging` sync on `minimap-canvas` `pointerdown`/`pointerup`/`pointercancel`/`blur`.
- Real host Chrome verification for `local-336`–`local-339` (including physical hardware hover `isTrusted=true & buttons=0`) remains explicitly UNVERIFIED; original Blizzard BGM, weapon/UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-340 unit idle/walk/attack animation state-machine & facing sync

- Extracted `getEntityAttackClipDuration(e)` and `resolveUnitAnimationState(e)` so unit `idle` / `walk` / `attack` state transitions, 17-row GRP direction row/mirror mapping, and FPS frame selection share one deterministic pipeline between simulation and rendering.
- Fixed `fireWeapon(attacker, target)` to snap non-building attacker `angle`, `turretAngle`, and `renderAngle` to `muzzleAng` before triggering `startEntityAttackAnimation()`, preventing units from firing in one direction while rendering their sprite facing another.
- Fixed `attackAnimTime` lifecycle: tracks `attackAnimActive`, plays the full configured attack clip duration (`frames / fps`) cleanly past recoil decay, resets `attackAnimActive = false` and `attackAnimTime = 0` upon completion (eliminating the leak up to 120 s), and immediately cancels stale attack poses when a unit moves (`moveToward` / stutter-step kiting) so walking never slides in a firing pose.
- Real host Chrome verification for `local-336`–`local-340` (including `local-339` map-edge/console verification and physical hover `isTrusted=true & buttons=0`) remains explicitly UNVERIFIED; original Blizzard BGM, weapon/UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete (community CESP voice packs are non-commercial test voices only).

## 2026-12-05 — local-341 original audio licensing audit & non-overlapping BGM/SFX/UI import/preview/audit pipeline

- Audited official Blizzard Entertainment copyright notices and Legal FAQ: original *StarCraft: Brood War* (1998) BGM, weapon/combat SFX, UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain proprietary Blizzard copyrighted assets with no open redistribution license. Zero unauthorized binaries were downloaded or bundled; all original Blizzard audio categories remain explicitly marked missing/incomplete in `assets/ASSET_PROVENANCE.md` and the in-app audit report.
- Added `classifyAudioSlotCategory(slotKey)` (`bgm` / `weapon_sfx` / `ui_sfx` / `unit_voice` / `community_voice`) and hardened `matchOriginalAudioSlot()` so explicit `voice_*` filenames (`voice_templar_storm.wav`, `voice_marine_rifle.wav`, `voice_tank_siege.wav`) and `bgm_*` / race soundtrack filenames (`bgm_terran_storm.mp3`, `terran_1.mp3`, `protoss 2.mp3`) never cross-slot into combat or UI SFX.
- Added `SFX.previewBgmSlot()` to stop overlapping previews and honor mute/zero-volume (`SFX.enabled=false`, `masterVol<=0`, `bgmVol<=0`), and wired `LOCAL_AUDIO_SLOTS` BGM preview callbacks to it.
- Extended provenance records in `SFX.loadLocalAudioFile()` with `category`, `sourceUrl`, `rightsHolder`, and `isTestFixture`, and updated `getLocalAssetAuditReport()` to version `local-341` with `audioByCategory` missing-slot breakdowns and `originalBlizzardAudioComplete: false`.
- Preserved `local-338`–`local-340` fixes and all recovery baselines (`repo_backup_local340` added); real host Chrome verification for `local-336`–`local-341` (and physical hover) remains explicitly UNVERIFIED.

## 2026-12-05 — local-342 zero synthetic audio fallback & end-to-end provenance persistence

- Disabled synthetic oscillator/noise audio fallback by default (`SFX.allowSynthFallback = false`) across `SFX.tone()`, `SFX.noise()`, `SFX.stepBgm()`, `SFX.previewBgmSlot()`, and new `SFX.previewSfxSlot()`: empty original BGM, weapon SFX, and UI SFX slots now stay strictly silent and explicitly display `原版音频未导入`, preventing synthesized audio from impersonating original Blizzard audio while keeping community CESP voices operational and separately labeled.
- Added optional provenance inputs (`#input-meta-source-url`, `#input-meta-rights-holder`, `#input-meta-license`, `#input-meta-author`) in `#modal-assets` plus manifest extraction (`sourceUrl`/`rightsHolder`/`license`/`author`) in `parseCespOrAudioManifest()`.
- Normalized missing provenance fields explicitly to `未核验` with honest `provenanceStatus` (`unverified_local` / `user_declared_unverified` / `community_cc_by_nc_non_blizzard` / `test_fixture_non_original`), persisted all fields in `LOCAL_ASSET_DB.put()`, restored them verbatim in `restoreLocalAssetsFromDb()` without clearing IndexedDB, and exported them in `getLocalAssetAuditReport()` (`version: 'local-342'`).
- Preserved all recovery baselines (`repo_backup_local341` added); real host Chrome verification for `local-336`–`local-342` (and physical hover) remains explicitly UNVERIFIED; original Blizzard BGM, weapon/UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-343 audit counter integrity, XSS HTML escaping & death sprite-sheet pipeline

- Fixed Codex Review Issue A in `getLocalAssetAuditReport()`: `verifiedOriginalAudioRecords` now counts strictly `provenanceStatus === 'verified_original'` (remaining `0` while no provably authorized Blizzard original files exist), and unverified local imports are separated into `candidateLocalOriginalAudioRecords`.
- Fixed Codex Review Issue B: added `escapeHtml()` and escaped all dynamic user/manifest/filename/provenance fields (`filename`, `relPath`, `sourceUrl`, `rightsHolder`, `manifestLicense`, `manifestAuthor`, `provenanceStatus`, `digest`, skip reasons) across `renderAssetAuditPanel()`, `renderAssetsModal()`, and `renderSpriteAssetList()`, blocking `<img onerror=...>` injection.
- Upgraded death animation sprite-sheet pipeline (`getEntityDeathClipDuration()`, `resolveDeathAnimationFrame()`): death animations now honor the loaded `death` sheet's true `frames / fps` duration (instead of hardcoding `0.56 s`), resolve 17-row GRP direction rows & horizontal mirroring from `da.angle`, apply `scale`/`offsetX`/`offsetY` anchors accurately, and composite optional team-color masks.
- Real host Chrome verification (Codex, strictly for `local-343` ONLY — does NOT certify `local-344`): opened local page via `http://127.0.0.1:4173/`, launched Free Practice showing `00:03`, `900矿/400气`; clicking bottom `"T SCV 50"` displayed `"训练中：SCV工程车（22% · 4.2s）"` and supply `7/18 → 8/18` with zero Chrome console errors/warnings (minerals read `954` afterward due to concurrent worker mining, not a net deduction claim). This proves page launch and bottom button clickability ONLY; physical edge-scroll hover (`isTrusted=true & buttons=0`) remains explicitly UNVERIFIED.
- Preserved all recovery baselines (`repo_backup_local342` added) and existing IndexedDB voice caches; original Blizzard BGM, weapon/UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-344 building destruction queue/research refunds, lift-off guard, Siege Tank & Vulture command sync

- Verified StarCraft: Brood War rules via Jay Scott's StarCraft AI mechanics reference (`http://satirist.org/ai/starcraft/blog/archives/822-cancellation-and-destruction.html`: destroyed producing building refunds 100% of all queued units; destroyed researching building refunds 75% floor of research cost; destroyed unfinished building refunds 0%) and Liquipedia `Lift_off` (`https://liquipedia.net/starcraft/Lift_off`: airborne buildings cannot produce units or upgrade).
- Updated building destruction cleanup in `updateSimulation()` to refund 100% mineral/gas cost of all queued units, refund `Math.floor(cost * 0.75)` of interrupted `activeResearch`, clear the queue, and refresh supply & top HUD immediately.
- Hardened Terran building Lift Off `fn` to explicitly reject `underConstruction`, active `queue`, incomplete `addon`, or `activeResearch`.
- Fixed Siege Tank command card (`slots[7]`) to disable with `变形中` label during `siegeTrans > 0` or Stasis/Lockdown, and synced `toggleSiegeMode()` to reset `G.cmdMode`, clear stale attack animation state, and re-render portrait.
- Fixed multi-Vulture Spider Mine command card (`slots[6]`) to sum remaining mines across all selected Vultures and stay enabled whenever any non-stunned selected Vulture has mines left.
- Preserved all recovery baselines (`repo_backup_local343` added) and existing IndexedDB voice caches; real host Chrome verification for `local-344` and physical edge-scroll hover (`isTrusted=true & buttons=0`) remain explicitly UNVERIFIED; original Blizzard BGM, weapon/UI SFX, 41 unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-345 Marine audio manifest/no-overlap pipeline, Protoss Pylon power & Zerg larva/creep boundaries

- Audited `StarCraft-Marine-Audio-for-Gemini-local345.zip` (SHA-256 `1bb916cc660752572faf61d1fa54d32126a23eef60cbdc06a8db981bba54af4d`): verified 18/18 MP3 SHA-256 hashes & sizes against `manifest.json` (`voice_marine_pissed` 7, `voice_marine_ready` 1, `voice_marine_what` 4, `voice_marine_yes` 4, `stim` 2; Blizzard property via community mirror, no redistribution license — NOT embedded in Canvas HTML, source ZIP, or Git; personal local test only; stays `unverified_local` with `verifiedOriginalAudioRecords: 0`).
- Extended `parseCespOrAudioManifest()` to parse `files[]` manifests with per-file `sourceUrl` and `rightsNote`-aware `unverified_local` provenance, fixed `matchOriginalAudioSlot()` regex for `tmasti` (`tmaSti00/01.mp3` → `stim` instead of `voice_marine`), and enforced single-channel unit voice non-overlapping playback (`SFX.activeVoiceSource`) so rapid clicks never stack overlapping voice audio.
- Note on Canvas runtime boundary: Gemini Canvas cannot directly read chat-uploaded attachments; users import local folders/files in-browser via `#input-batch-audio`, so real host Chrome audible playback of the 18 Marine MP3s remains UNVERIFIED.
- Enforced Protoss Pylon psi-field placement validation in `canPlaceBuilding()` (`gateway`/`cannon`/`battery`/`robotics`/`stargate` require a completed friendly Pylon within `215 px`) alongside power-loss training freeze, and fixed `isOnFriendlyCreep()` to require numeric `b.def.creep > 0` so Sunken/Spore `creep: true` booleans cannot falsely count as creep generators.
- Real host Chrome reproduction failure (Codex, `local-345` on `http://127.0.0.1:4173/`): selecting `manifest.json` + 18 Marine MP3s via `MENU → 本地音频与精灵包` file picker left audit showing only the existing 121 CESP records with zero `TMa*.mp3`, `voice_marine` and `stim` showing unloaded, and reload failing to persist them (earlier run briefly showed `stim` 2 clips but never `voice_marine`, lost on refresh).
- Preserved all recovery baselines (`repo_backup_local344` added) and existing IndexedDB voice caches; original Blizzard BGM, weapon/UI SFX, remaining original unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-346 real file-picker import, self-contained Blob IndexedDB persistence & audit UI refresh fix

- Root-caused and fixed the real Chrome file-picker / IndexedDB reload failure reported on `local-345`:
  1. Cloned decoded audio `ArrayBuffer` into a self-contained `new Blob([ab], { type })` in `SFX.loadLocalAudioFile()` before persisting to `LOCAL_ASSET_DB.put()`, preventing Chrome ephemeral `<input type="file">` `File` handles from losing readability across page reloads while preserving all 121 existing CESP IndexedDB records untouched.
  2. Snapshotted `Array.from(input.files)` before resetting `input.value = ''`, added BOM-safe JSON manifest reading, enabled `audioByPath[relLow] || audioByPath[base] || audioByBase[base]` fallback so root `manifest.json` matches both flat multi-file picker and subfolder uploads, and recorded explicit `decodeAudioData` / `idb_persist_failed` errors in `LAST_IMPORT_SKIPPED` instead of swallowing failures silently.
  3. Updated `openAssetsModal()` to render `renderAssetAuditPanel()` and `renderSpriteAssetList()` immediately alongside `renderAssetsModal()`, and added same-unit subcategory fallback (`what` → `ready`/`yes`/`pissed`) in `SFX.playUnitVoice()`.
- Preserved zero-MP3 packaging policy (0 MP3 binaries in Canvas HTML, source ZIP, or Git), `verifiedOriginalAudioRecords: 0`, and all recovery baselines (`repo_backup_local345` added).
- Real host Chrome verification (`Ixchelt` profile on `http://127.0.0.1:4173/`, strictly for `local-346` ONLY — profile separation corrected): confirmed **18 Marine/Stim audio records** imported and **restored after page reload** (`voice_marine`: `16段 (ready:1/what:4/yes:4/pissed:7)`, `stim`: `2段`, audit lists `18` records). Clicking preview showed Chrome's `"正在播放音频"` tab indicator, while acoustic audibility remains explicitly **UNVERIFIED** (cannot independently confirm sound output).
- Profile separation correction: the **121 CESP records** exist ONLY in a separate ChatGPT extension test profile (`可乐`), NOT in host Chrome (`Ixchelt`). Do NOT merge them or claim host Chrome has 139 records; both profiles' IndexedDB caches remain untouched. Physical edge-scroll hover (`isTrusted=true & buttons=0`) remains **UNVERIFIED**.

## 2026-12-05 — local-347 complete 4-state unit animation + team-color mask import/reload pipeline

- Corrected `local-346` Chrome profile provenance in `docs/progress.md` (`Ixchelt` host Chrome = 18 Marine/Stim restored, acoustic audibility UNVERIFIED; `可乐` separate test profile = 121 CESP; zero IndexedDB clearing).
- Fixed 4-state (`idle` / `walk` / `attack` / `death`) unit sprite + team-color mask import/reload pipeline in `src/game.js`:
  1. Preserved existing `ART_SHEET[unitKey][stKey].maskImg` inside `loadLocalSpriteFile()` so loading team-color masks before sprites never wipes out the mask.
  2. Awaited `img.onload`/`img.onerror` inside both `loadLocalSpriteFile()` and `loadLocalSpriteMaskFile()`, cloned decoded bytes into self-contained `Blob` objects before `LOCAL_ASSET_DB.put()`, added `sprite_mask` persistence in `loadLocalSpriteMaskFile()`, and restored `kind === 'sprite_mask'` in `restoreLocalAssetsFromDb()`.
  3. Propagated `sourceType` and `isTestFixture` flags from sprite manifests so non-original test fixtures are explicitly labeled and never mistaken for Blizzard `.grp` sprites.
- Preserved zero-MP3 packaging policy (0 MP3 binaries in Canvas HTML, source ZIP, or Git) and all recovery baselines (`repo_backup_local346` added); real host Chrome verification for `local-347`, acoustic audibility, and physical edge-scroll hover remain explicitly UNVERIFIED; original Blizzard 3-race BGM, weapon/UI SFX, remaining original unit voices, `.grp` sprites, and `.smk` portraits remain missing/incomplete.

## 2026-12-05 — local-348 sprite audit integrity, unified sprite importer & provenance persistence

- Audited `local-347` sprite import and audit reporting, fixing four real gaps:
  1. Fixed `spriteAnimStatesLoaded` in `getLocalAssetAuditReport()` to count only `kind === 'sprite' && SPRITE_ANIM_STATES.includes(animState)` (stopping team-color masks and portraits from double-counting as animation states) and added separate `spriteMasksLoaded`, `originalBlizzardSpritesComplete: false`, `verifiedOriginalSpriteRecords` (strictly `0`), and `testFixtureSpriteRecords`.
  2. Fixed `hasTestFixtures` to inspect both audio and sprite records, and exposed `isTestFixture` + `provenanceStatus` inside `getUnitAnimationInventory()`.
  3. Added `buildSpriteProvenance()` so `sourceUrl`, `rightsHolder`, `manifestLicense`, and `provenanceStatus` persist across IndexedDB reloads for both `sprite` and `sprite_mask` records (defaulting missing fields to `未核验`).
  4. Unified `#input-batch-sprites` to delegate to `importLocalAssetBatch()` (after snapshotting `Array.from(ev.target.files)` and clearing `ev.target.value`), giving all 4 local import entry points identical BOM-safe JSON, mask, self-contained Blob, and XSS-escaped audit behavior.
- Recorded explicit rejection of `pmaoui/starcraft-soundboard` (Blizzard-owned, no redistribution license) in `assets/ASSET_PROVENANCE.md`; zero MP3 or unlicensed Blizzard assets are bundled in Canvas HTML, source ZIP, or Git; empty original audio slots stay strictly silent.
- Preserved all recovery baselines (`repo_backup_local347` added) and untouched IndexedDB caches; real host Chrome verification for `local-348` and physical edge-scroll hover remain explicitly UNVERIFIED; pixel-accurate original `.grp` animations and original Blizzard BGM/weapon/UI SFX remain missing/incomplete.
- **Codex real host Chrome check (2026-12-06, Ixchelt profile, `http://127.0.0.1:4173/`)**: the local-348 page launched, entered Free Training with 900 minerals / 400 gas, and the bottom `T SCV 50` control queued an SCV. The UI showed `Training SCV Engineer (7% · 5.1s)` and supply changed from 7/18 to 8/18; displayed minerals included passive mining and are not treated as net spend. This verifies page startup and the bottom training control only; console logs and physical edge-hover scrolling were not checked and remain UNVERIFIED.

## local-349 (2026-12-05, based on `CokeStarCraft-main-local-348-reviewed.zip`)
- **Restorable Baseline**: `repo_backup_local348_reviewed/` (exact copy of `CokeStarCraft-main-local-348-reviewed.zip`, SHA-256 `424d6bceec4c29f18ccdb3338bf042c058e02313371ddd87305b8ccd0e0fcb0a`, 9 source files, 0 MP3). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local347/`) preserved untouched.
- **Community Voice Audit & Original BGM/SFX Boundary**:
  - Audited both attached local test voice packs (`StarCraftCommunityVoices-for-Gemini-20261205.zip`: 8 PeonPing CESP packs / 116 MP3s, `CC-BY-NC-4.0`; `StarCraft-Marine-Audio-for-Gemini-local345.zip`: 18 Marine/Stim MP3s + `manifest.json`, community mirror of Blizzard property, no redistribution license).
  - Neither pack contains original Blizzard BGM, weapon/combat SFX, or UI SFX; routing remains strictly isolated to voice/stim slots (`SFX.allowSynthFallback = false`, all missing original BGM/weapon/UI SFX slots remain silent and clearly labeled unimported, 0 MP3s bundled into Canvas HTML, source ZIP, or Git, IndexedDB untouched).
- **Camera Edge-Scroll vs Bottom HUD Controls Fix**:
  - Extended `EDGE_HUD_BLOCK_SELECTOR` in `src/game.js` with `#cmd-tooltip`, `#cg-tooltip`, `#build-banner`, `#radio-sub`, `#alert-feed`, `#pause-banner`, `#cheat-bar`, and `#nuke-banner` so hovering bottom-anchored command tooltips, build banners, alert feeds, or radio subtitles right above `#console-shell` never triggers downward edge-scroll, while offset/scaled canvas map edges still scroll cleanly.
- **Original Sprite Animation Pipeline Upgrade**:
  - Upgraded `previewLoadedSprite(unitKey, stateOverride)` and added `cycleSpritePreviewState(delta)` (plus `#sprite-preview-state-next` button in `index.html`) to switch across loaded `idle`/`walk`/`attack`/`death` states, composite `sh.maskImg` team-color masks on the preview canvas via `getTeamColorMaskCanvas()`, apply `offsetX`/`offsetY` anchors, escape dynamic text with `escapeHtml()`, and display explicit `[⚠ 测试夹具 (非原版 .grp)]` / `provenanceStatus` and mask badges.
  - Updated `buildLocalAssetsManifestTemplate()` from stale `local-330` to `local-349` with provenance metadata and a team-color `isMask: true` sprite entry.
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `test_local349_edge_hud_sprite_preview.js` failed before fix (`camY=672.9` when hovering `#cmd-tooltip`) and PASS after fix; full 18-suite regression (`test_local349`..`test_local335` + 3× `test_0703f67_edge`) PASS; 2× deterministic `pack_0703f67.py` builds identical with 0 MP3s.
  - **Real Host Chrome (`local-349`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; all physical mouse hover edge-scroll `isTrusted=true && buttons=0` remains **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)** — original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits are still missing.

## local-350 (2026-12-06, based on `CokeStarCraft-main-local-349.zip`)
- **Restorable Baseline**: `repo_backup_local349/` (exact copy of `CokeStarCraft-main-local-349.zip`, SHA-256 `429e2d05758296b30f66fd6c573c6fd9d58f841d32d60d2de2fc2ab73589b44a`, 9 source files, 0 MP3). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local348_reviewed/`) preserved untouched.
- **32-Direction ↔ 17-Row/Mirror Sprite Previewer & 4-State Controls**:
  - Added `getSpritePreviewDirectionMapping(dir32, rowCount)` delegating directly to in-game `resolveSpriteSheetDirection(angleRad, rowCount)` so all 32 preview directions (`0..31`, labeled with 32-point compass `N`..`NbW` and exact degree) map 1-to-1 with StarCraft 17-row `.grp` sheets (`0..16` native rows, `17..31` mirrored rows `15..1`).
  - Added `setSpritePreviewDirection(dir32)`, `stepSpritePreviewFrame(delta)`, `toggleSpritePreviewPlay()`, `getSpritePreviewState()`, and UI controls (`#sprite-preview-dir-range` 0–31 slider, `#sprite-preview-play`, `#sprite-preview-frame-next`) in `index.html`.
  - Separated pure frame rendering from timer ticks so rotating direction never inadvertently advances `frameIdx`; preserved current `direction32` across `idle`/`walk`/`attack`/`death` state cycling; enforced `loopMode='once'` (clamp at final frame) for `death` vs `loopMode='loop'` for `idle`/`walk`/`attack`, with per-state `fps`/interval, `offsetX`/`offsetY` anchors, `sh.maskImg` team-color compositing, and explicit `[⚠ 测试夹具 (非原版 .grp)]` badging.
- **Edge-Scroll & Bottom HUD Regression Preserved**:
  - Kept `local-349` `EDGE_HUD_BLOCK_SELECTOR` coverage (`#cmd-tooltip`, `#cg-tooltip`, `#build-banner`, `#radio-sub`, `#alert-feed`, `#pause-banner`, `#cheat-bar`, `#nuke-banner`) and verified via `test_local349_edge_hud_sprite_preview.js`, `test_local339_edge_console.js`, and 3× `test_0703f67_edge.js`.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `test_local350_sprite_dir32_preview.js` failed before fix (`getSpritePreviewDirectionMapping must exist`) and PASS after fix; all 19 test runs (`test_local350`..`test_local335` + 3× `test_0703f67_edge.js`) PASS; standalone HTML boot smoke PASS; 2× deterministic `pack_0703f67.py` builds identical with 0 MP3s.
  - **Real Host Chrome (`local-350`, Ixchelt profile, Gemini Canvas)**: opened the local-350 Canvas build, selected Free Training and launched the match; clicked the bottom `T SCV 50` control. The live UI showed in-game time `01:32`, APM 2, supply `8/18` (from `7/18`), and `Training SCV Engineer (8% · 5.0s)`. Mineral display included ongoing mining, so it is not reported as net spend. This proves this Canvas build launches and the bottom production control works. Chrome console logs were not inspected. Physical mouse hover edge-scroll (`isTrusted=true && buttons=0`) remains **UNVERIFIED**.
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-351 (2026-12-05, based on `CokeStarCraft-main-local-350-reviewed.zip`)
- **Restorable Baseline**: `repo_backup_local350_reviewed/` (exact copy of `CokeStarCraft-main-local-350-reviewed.zip`, SHA-256 `8dcae8a36bcb6c79d5435ae6b5e6d77533763544a5810281e916416427eaafdb`, 9 source files, 0 MP3; includes Codex's verified `local-350` real Ixchelt host Chrome observation). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local349/`) preserved untouched.
- **Reproducible Test Suite & Metadata-Only Fixtures Exported Inside Repo/ZIP (`tests/`)**:
  - Exported all 17 specialty & historical regression test scripts (`tests/test_0703f67_edge.js`, `tests/test_local335_hud.js`..`tests/test_local351_export_suite.js`), zero-dependency runner `tests/run_all.js`, and 2 metadata-only non-original JSON fixtures (`tests/fixtures/cesp_metadata_fixture.json`, `tests/fixtures/marine_metadata_fixture.json`, explicitly marked `isMetadataOnlyTestFixture: true`, **0 audio bytes**).
  - Removed all hardcoded sandbox paths so Codex can unzip `CokeStarCraft-main-local-351.zip` anywhere and run `node tests/run_all.js` directly (with optional `CESP_ZIP_PATH` / `MARINE_ZIP_PATH` env vars to test against local voice archives).
- **Audio & Original Asset Boundary**:
  - The two attached voice ZIPs (`StarCraft-Marine-Audio-for-Gemini-local345.zip`, SHA-256 `1bb916cc660752572faf61d1fa54d32126a23eef60cbdc06a8db981bba54af4d`, 18 MP3s; `StarCraftCommunityVoices-for-Gemini-20261205.zip`, SHA-256 `03658dfb9d77af9e18e68eb0633f75ae86ee437558b0a1cb389d8dfe16815828`, 116 MP3s) are community voice packs only — NOT original BGM, weapon SFX, or UI SFX.
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `test_local351_export_suite.js` failed before fix (`Missing exported file in repo/ZIP: tests/run_all.js`) and PASS after fix; `node tests/run_all.js` passed all 20 test runs (`test_local351`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke both in workspace and after clean extraction of `CokeStarCraft-main-local-351.zip` into `/tmp`; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-351`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; physical mouse hover edge-scroll `isTrusted=true && buttons=0` remains **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

### Codex Independent Review (2026-12-06)
- Downloaded `CokeStarCraft-main-local-351.zip` from the Gemini conversation and verified its SHA-256 (`5600010c0c71b38d35379f28fe385eb8ef03b936721d919abb046c51fcecf0e1`), 30-file inventory, and clean ZIP integrity. The archive contains no MP3/WAV/OGG/GRP/SMK files.
- The first local-worktree run of `test_local351_export_suite.js` failed because its recursive “no media” scan included the pre-existing, Git-ignored local-only `assets/community-voices/` and `assets/original-audio/` folders. `git check-ignore` confirmed both folders are excluded from Git; they were not changed or added to the source archive. Updated the export check to skip `.git` metadata and only those two local-only asset directories, while continuing to scan the packaged source tree for forbidden media.
- Re-ran `node tests/run_all.js` from the repository with `CESP_ZIP_PATH` and `MARINE_ZIP_PATH` pointing to the existing local voice test archives: all 20 test runs and the Node VM boot smoke passed; `git diff --check` and `node --check src/game.js` passed. This is Node/test evidence, not proof of physical mouse hover or acoustic playback.
- No game runtime behavior changed in this independent review; local-351 physical edge-scroll hover remains **UNVERIFIED**.

## local-352 (2026-12-05, based on `CokeStarCraft-main-local-351-codex-reviewed.zip`, commit `29d9407`)
- **Restorable Baseline**: `repo_backup_local351_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-351-codex-reviewed.zip`, SHA-256 `c41ddf32b8cfa6c99f8b0b6ddbab88210e5fb30c359aa943ba775919b6f65dec`, 30 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local350_reviewed/`) preserved untouched.
- **Real Host Chrome Evidence Scoped to `local-351`**: Codex confirmed `local-351` launched Free Training in Gemini Canvas real Chrome and clicking `T SCV 50` queued SCV training with supply `7/18 → 8/18`; this proves Canvas launch and bottom button clickability, NOT physical hover edge-scroll (`isTrusted=true && buttons=0`), which remains **UNVERIFIED**.
- **Camera Edge-Scroll vs. Bottom HUD / Tooltip / Resize / Scaled Input Fixes (`src/game.js`)**:
  - **Root Cause Fixed (`pointer-events: none` Tooltip Pass-Through)**: Because `#cmd-tooltip` (`bottom: 184px`, sitting right above `#console-shell` in the bottom edge-scroll strip) and `#cg-tooltip` use `pointer-events: none`, real browsers pass `document.elementFromPoint()` straight through them to `#game-canvas`. Added `isPointerOverVisibleHudOverlay(clientX, clientY)` using live visibility + `getBoundingClientRect()` hit-testing inside `getEdgeScrollCandidate()`, blocking edge-scroll strictly over currently visible tooltip/banner geometry without blocking bare bottom map edge-scroll outside them.
  - **Window Resize / Zoom Re-Projection**: Updated `resizeCanvas()` to clear stale `edgeScrollCandidate`/`edgeScrollSince`/`edgeScrollArmed` and re-project `G.mouseClient` through the updated canvas bounding rect so resizing a window over a hovering cursor never leaves phantom edge-scroll active.
  - **CSS-Scaled Drag Panning & Input Hardening**: Scaled middle-mouse drag panning (`G.drag.panning`) by `(G.viewW / rect.width, G.viewH / rect.height)`; cleared stuck `G.drag.active`/`panning` in `clearPointerViewport()` on `blur`/`pointercancel`/`visibilitychange`; guarded `wheel` scrolling against `G.paused` and cleared `G.followId` + `edgeScrollCandidate` on wheel pan.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `tests/test_local352_edge_hud_geometry_resize.js` failed before fix (`Visible pointer-events:none #cmd-tooltip must block bottom edge-scroll even when elementFromPoint returns canvas, got camY=672.9`) and PASS after fix; `node tests/run_all.js` passed all 21 test runs (`test_local352`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke both in workspace and after clean extraction of `CokeStarCraft-main-local-352.zip` into `/tmp`; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
- **Gemini's Real Host Chrome Status (`local-352`)**: Gemini marked host-browser testing **UNVERIFIED** because its execution sandbox had no host Chrome; physical mouse hover edge-scroll (`isTrusted=true && buttons=0`) and Chrome console logs were not verified by Gemini.
- **Codex Independent Review (`2026-12-06`)**:
  - Downloaded `CokeStarCraft-main-local-352.zip` from the Gemini conversation and verified SHA-256 `311abc5ba216f348d585aca7c149da04db6c2298b4545f22a8d1e62747bdf3a1`, 31 files, 19 test scripts, and zero MP3/WAV/OGG/FLAC/M4A/OPUS/GRP/SMK payloads.
  - Independently ran `node --check src/game.js` and `node tests/run_all.js` in both the clean ZIP extraction and the local repository: all 21 test runs and the Node VM playable-state boot smoke passed. Source review confirmed the tooltip geometry guard preserves bare bottom-map edge scrolling; test coverage uses Node mocks and does not establish physical hover behavior.
  - **Real Chrome (Gemini Canvas, Ixchelt profile)**: started `local-352` Free Training and clicked the visible bottom `T SCV 50` control. The live game showed supply `7/18 → 8/18` and `Training SCV Engineer (3% · 5.3s)`. This confirms Canvas launch and bottom-button operation only; Chrome console logs and physical edge-scroll hover remain **UNVERIFIED**.
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-353 (2026-12-05, based on `CokeStarCraft-main-local-352-codex-reviewed.zip`, commit `665ce5e`)
- **Restorable Baseline**: `repo_backup_local352_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-352-codex-reviewed.zip`, SHA-256 `b3f7746440fe720be4d4459136134589b0842952ee6e92a856c6c1ac02fc4429`, 31 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local351_codex_reviewed/`) preserved untouched.
- **Marine Runtime 4-State (`idle`/`walk`/`attack`/`death`) Animation Pipeline Fixes (`src/game.js`)**:
  - **1-Frame `idle` Wobble Suppression**: Replaced `hasMultiFrameSheet` wobble checks in `drawEntity()` with `hasSpriteSheet` (`!!(sheet && sheet.img)`), eliminating procedural `dirOffY` (`-1.5px`/`+1.0px`), `bob`, `rkScale`, `rotate(stride)`, and `scale(sq)` snap when a unit transitions between a 1-frame `idle` sheet and multi-frame `walk`/`attack` sheets.
  - **Unified Scaled Anchor & Mask Parity**: `resolveUnitAnimationState(e)` and `resolveDeathAnimationFrame(da)` now both compute and expose `hasSpriteSheet`/`hasSheet`, `hasMask`, `scale`, `offsetX`, `offsetY`, `dw`, `dh`, and unified `drawX = Math.floor(-dw / 2 + offsetX)` / `drawY = Math.floor(-dh / 2 + offsetY)` (preserving `local-343` world-pixel anchor contract), with `G.deathAnims` carrying `sheetKey` (preserving `tank_siege → tank` fallback) and compositing `maskImg` team-color overlays cleanly until removal at `da.t >= da.maxT`.
  - **Explicit Non-Original Fixture Scope**: Verified strictly with `test_fixture_non_original` 17-row Marine test sheets + masks (`verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`, `hasTestFixtures = true`). Not original Blizzard `.grp` art.
- **Map Edge-Scroll & HUD Regression Preserved**: Retained all `local-352` visible `pointer-events: none` tooltip geometry guards, resize pointer re-projection, CSS-scaled drag panning, and paused wheel guards.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `tests/test_local353_marine_4state_runtime.js` failed before fix (`resolveUnitAnimationState must expose hasSpriteSheet=true for 1-frame idle sheet`) and PASS after fix; `node tests/run_all.js` passed all 22 test runs (`test_local353`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke both in workspace and after clean extraction of `CokeStarCraft-main-local-353.zip` into `/tmp`; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-353`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; physical mouse hover edge-scroll `isTrusted=true && buttons=0`, HUD hover lock, and Chrome console logs remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-354 (2026-12-05, based on `local-353`)
- **Restorable Baseline**: `repo_backup_local353/` (exact copy of `local-353`, ZIP SHA-256 `ce495537d0aef8431744cd4f45fcc853d98891a539ed2a760fb85581a73044af`, 32 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local352_codex_reviewed/`) preserved untouched.
- **BGM / Weapon / Command / UI SFX Local Import & Event Routing (`src/game.js`)**:
  - Extended `UI_SFX_KEYS` (`order`, `error`, `alert`) and `WEAPON_SFX_KEYS` (`scan`, `cloak`, `heal`, `matrix`, `irradiate`, `swarm`, `plague`, `consume`, `stasis`), added matching rules in `matchOriginalAudioSlot()` (including `terran_theme`/`protoss_theme`/`zerg_theme` BGM aliases, `tbuerr`/`pbuerr`/`zbuerr`/`ui_error`, `ui_order`, `ui_alert`, `tadrdy`, `tmiscn`, `twrclo`/`pdtclo`, `tmdhea`), and wired `playCustom()` into `SFX.order()`, `SFX.error()`, `SFX.alert()`, `SFX.scan()`, `SFX.cloak()`, and `SFX.heal()`.
  - Kept `voice_*` strictly isolated from BGM/weapon/UI SFX (`voice_marine_error.mp3` → `voice_marine`, `voice_medic_heal.mp3` → `voice_medic`) and kept `SFX.allowSynthFallback = false` so all unimported original slots stay strictly silent.
- **Multi-Race 4-State Runtime Animation Coverage**:
  - Extended `local-353` runtime 4-state (`idle`/`walk`/`attack`/`death`) verification across 5 representative units (`zealot`, `zergling`, `dragoon`, `hydralisk`, and `tank` / sieged `tank_siege` death fallback) using explicit `test_fixture_non_original` 17-row sheets + team-color masks.
- **Audio & Original Asset Boundary**:
  - Re-verified the two existing attached community voice ZIPs via `CESP_ZIP_PATH` and `MARINE_ZIP_PATH` in Node `vm` strictly within their unit-voice scope; zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `tests/test_local354_audio_routing_multirace_anim.js` failed before fix (`matchOriginalAudioSlot(ui_error.wav) expected 'error', got 'null'`) and PASS after fix; `node tests/run_all.js` passed all 23 test runs (`test_local354`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke both with metadata fixtures AND with `CESP_ZIP_PATH`/`MARINE_ZIP_PATH` pointing to the attached local voice archives, plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-354`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; acoustic playback, physical mouse hover edge-scroll `isTrusted=true && buttons=0`, HUD hover lock, and Chrome console remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

### local-354 Codex Review Fix (2026-12-05 — 6 Spell SFX Routing & Matchers)
- **Codex Review Finding**: `WEAPON_SFX_KEYS` listed `matrix`, `irradiate`, `swarm`, `plague`, `consume`, and `stasis`, but `SFX.matrix()`, `SFX.irradiate()`, `SFX.swarm()`, `SFX.plague()`, `SFX.consume()`, and `SFX.stasis()` lacked `playCustom()` / `_record()` calls and `matchOriginalAudioSlot()` lacked filename mappings for those 6 slots.
- **Fix Applied**:
  - Wired `this.playCustom('<slot>', ...)` + `this._record('<slot>', ..., true)` into all 6 methods while keeping `allowSynthFallback = false` silent when unimported.
  - Added non-colliding filename matchers in `matchOriginalAudioSlot()` (`tvedef`/`defensive_matrix`, `tveirr`/`irradiate`, `zdeswa`/`dark_swarm`, `zdepla`/`plague`, `zdecon`/`consume`, `parsta`/`stasis`), preserving `voice_*` priority isolation so unit voices never cross-slot into weapon/spell SFX.
  - Added failing-first test `tests/test_local354_spell_sfx_routing.js` (failed before fix with `matchOriginalAudioSlot(defensive_matrix.wav) expected 'matrix', got 'null'`, PASS after fix).
  - Re-ran `node --check src/game.js`, all 24 exported test runs (`node tests/run_all.js` including both real attached voice archives via `CESP_ZIP_PATH`/`MARINE_ZIP_PATH` and clean `/tmp` unzip), boot smoke, and 2× deterministic `pack_0703f67.py` builds (0 forbidden media). Real host Chrome & physical hover remain **UNVERIFIED**.

## local-355 (2026-12-05, based on `CokeStarCraft-main-local-354-codex-reviewed.zip`, commit `4c6b2d5466bc61dbc78fc104d92d93ce55d60826`)
- **Restorable Baseline**: `repo_backup_local354_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-354-codex-reviewed.zip`, SHA-256 `c9dd4a2b1cdd2506c9c4b00ea99d305d1c9a92ea261a8b60f242c97b82539019`, 34 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local354_pre_reviewfix/`) preserved untouched.
- **Air Unit (`wraith`) & Defensive Building (`turret`) 4-State Runtime Animation & Weapon SFX Linkage (`src/game.js`)**:
  - Added `resolveBuildingAnimationState(e)` so attacking buildings track full `attackAnimActive` / `attackAnimTime < attackDuration` clips (no longer cut off early when `recoil <= 0.08`), support 17-row directional facing + horizontal mirroring, world-pixel `(offsetX, offsetY)` anchors, and `maskImg` team-color compositing in `drawEntity()`.
  - Updated `fireWeapon(attacker, target)` so defensive buildings (`turret`, `cannon`, `spore`, `sunken`, `bunker`) rotate `angle`/`turretAngle`/`renderAngle` toward their target on fire, and allowed destroyed buildings with loaded `ART_SHEET[e.type].death` sheets to spawn `G.deathAnims` with full mask + cleanup.
  - Verified both Wraith (air unit: ground `laser` + air `missile` SFX linkage, 4-state 17-row direction/mirror/mask/cleanup) and Missile Turret (defensive building: `missile` SFX linkage, full 0.5s attack clip, West mirror, mask, deathAnim cleanup) using explicit `test_fixture_non_original` fixtures (`verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Map Edge-Scroll & HUD Isolation Preserved**: Retained all `local-352` visible `pointer-events: none` tooltip geometry guards, resize re-projection, scaled drag panning, and bottom HUD button clickability regressions (`test_local352`, `test_local349`, `test_local339`, 3× `test_0703f67_edge.js`).
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic (Gemini-reported run)**: Gemini reports `node --check src/game.js` PASS; `tests/test_local355_air_building_anim_fire.js` failed before fix (`resolveBuildingAnimationState must exist`) and PASS after fix; `node tests/run_all.js` passed all 25 test runs (`test_local355`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke both with real attached voice archives (`CESP_ZIP_PATH`/`MARINE_ZIP_PATH`) and after clean `/tmp` unzip; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files. Codex's independent rerun without audio path variables is documented below.
  - **Gemini Host Chrome (`local-355`)**: **UNVERIFIED** from Gemini's MicroVM (no host Chrome); physical mouse hover edge-scroll `isTrusted=true && buttons=0`, HUD hover lock, acoustic playback, and Chrome console remain **UNVERIFIED**.
  - **Codex Independent Review (2026-12-06)**: Downloaded `CokeStarCraft-main-local-355.zip` and confirmed SHA-256 `e0ba3f9a382240a7842dbaf739b6dc0821e10b17ded41b8f486be95159bd00d1`, 35 tracked files, and 0 audio/image/GRP/SMK binaries. Independently ran `node --check src/game.js` and `node tests/run_all.js` in both a clean ZIP extraction and the synced repository: 25/25 tests plus Node VM boot smoke passed. These runs had no `CESP_ZIP_PATH`/`MARINE_ZIP_PATH`, so they do not verify MP3 import or audible output. In the real host Chrome Gemini Canvas, Codex started Free Training and clicked `T SCV 50`; UI changed from `7/18` to `8/18` and showed SCV training queued. This verifies launch and bottom-button operation only. Physical hover edge-scroll, HUD hover lock, acoustic playback, and Chrome console remain **UNVERIFIED**.
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-356 (2026-12-06, based on `CokeStarCraft-main-local-355-codex-reviewed.zip`, commit `5d607dc611ade7eff44cbb2ee76c34a9a7e13e07`)
- **Restorable Baseline**: The exact local-355 reviewed ZIP is preserved at `../coke-starcraft-baselines/repo_backup_local355_codex_reviewed/CokeStarCraft-main-local-355-codex-reviewed.zip` (SHA-256 `08492489794a11a43a604f5d58218df4e08b4a9a2c3c2394bb44a6525c7582f6`, 35 files, 0 forbidden media), alongside its clean extraction. Its Git recovery point is commit `5d607dc611ade7eff44cbb2ee76c34a9a7e13e07`.
- **Camera Edge-Scroll Bottom-Corner Pass-Through Anti-Jerk Fix & Multi-Window Matrix (`src/game.js`)**:
  - **Root Cause Fixed**: Previously, when sweeping diagonally downward-right into `#cmd-panel` or downward-left into `#minimap-frame` across the 12px bottom map strip (`dy === 1, dx === ±1`), the 140ms dwell suppressed `_edy` but immediately fired `_edx`, jerking the camera horizontally (`+48.9px` in 99ms) before the pointer reached the bottom HUD buttons/minimap.
  - **Fix**: Unified `_bottomDwellWaiting = (_candidate.dy === 1 && _edgeHoldMs < EDGE_SCROLL_BOTTOM_DWELL_MS)` to hold BOTH `_edx` and `_edy` at `0` during brief bottom-strip pass-throughs, while deliberate holds `>= 140ms` still scroll diagonally cleanly.
  - Verified across 3 window sizes (`640×420`, `1280×720`, `1920×1080`): bare map edges scroll cleanly, visible `pointer-events: none` `#cmd-tooltip` locks bottom edge-scroll, and hovering `#minimap-frame` / `#cmd-panel` never scrolls.
- **Protoss & Zerg Shooting/Death Animation & SFX Linkage Expansion**:
  - Verified Protoss Photon Cannon (`cannon` → `photon` SFX), Zerg Mutalisk (`mutalisk` → `acid` SFX), and Zerg Sunken Colony (`sunken` → `burrow` SFX) across full 4-state (`idle`/`walk`/`attack`/`death`), 17-row direction/mirroring, world-pixel anchors, team-color masks, and `deathAnim` cleanup using explicit `test_fixture_non_original` fixtures (`verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic (Gemini-reported)**: `node --check src/game.js` PASS; `tests/test_local356_edge_corner_dwell_multiwindow_anim.js` failed before fix (`Brief pass-through (<140ms) at bottom-right corner above #cmd-panel must NOT jerk camX (got 648.906)`) and PASS after fix; Gemini reports all 26 test runs plus boot smoke and 2× deterministic builds with 0 forbidden media files. Codex's separate clean-extraction and synced-repository reruns are recorded below.
  - **Real Host Chrome (`local-356`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; physical mouse hover edge-scroll `isTrusted=true && buttons=0`, HUD hover lock, acoustic playback, and Chrome console remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

### Codex Independent Review (2026-12-06)
- Downloaded `CokeStarCraft-main-local-356.zip`; its SHA-256 `11e29221701fea68a803c19778e5c9488236434db1ddb0fd4398b3246288c731` and size `909,329` bytes match Gemini's report. The archive contains 36 source/test files and no MP3/WAV/OGG/GRP/SMK or image binaries.
- In a clean `/tmp` extraction, independently ran `node --check src/game.js` and `node tests/run_all.js` twice: once without audio archive paths and once with `CESP_ZIP_PATH` and `MARINE_ZIP_PATH` pointing at the existing local community voice archives. Both runs passed all 26 exported test runs and Node VM `BOOT_SMOKE`; the latter confirms import/routing tests against those local archives, not audible playback.
- Reviewed the `local-356` camera change and failing-first regression: the Node VM test catches the prior `camX=648.906` brief diagonal pass-through, checks the 140ms deliberate-hold behavior and HUD exclusion at 640×420, 1280×720, and 1920×1080. It uses synthetic pointer events and is not evidence of physical mouse behavior.
- **Real Host Chrome (local source server, `127.0.0.1:4173`)**: after a hard reload, the visible start overlay reported `local-356`. Clicking bottom `T SCV 50` changed supply from `7/18` to `8/18` and exposed `取消训练 SCV 工程车`; clicking cancel restored `7/18` and displayed `已取消训练 SCV 工程车（退还 50 矿）`. This verifies the page loaded from the synced local-356 source and the bottom production/cancel controls work.
- **Chrome DevTools Console**: with “Only show messages from current context” disabled, DevTools showed 1 error (`/favicon.ico` 404) and 18 repeated warnings: `The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page.` These are real host-browser findings; the AudioContext warnings mean startup audio initialization still needs a user-gesture-safe fix. Physical pure hover (`isTrusted=true && buttons=0`) and acoustic audibility remain **UNVERIFIED**.
- **Visible fidelity copy finding**: the start overlay still claims `48 项预渲染原画 · 三族完整版`, `三族专属配乐`, and fully implemented micro-controls while original sprites/audio and some mechanics remain unverified or missing. Correct these claims and display actual completion status in a follow-up iteration.
- Existing community packs are voice-only test assets (116 CESP clips under CC-BY-NC-4.0 and 18 Marine/Stim clips without redistribution permission). They are not original BGM, combat SFX, or UI SFX; no original Blizzard audio file was found to upload. Keep the missing original slots silent and marked incomplete.
- **Overall Replication Goal**: Remains **in progress (< 100%)**.
