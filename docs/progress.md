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

### Codex Independent Review (2026-12-06)
- **Downloaded artifact**: `/Users/shangguan/Downloads/CokeStarCraft-main-local-359.zip`; SHA-256 `d47a7dc07102baeb7b6a18f5f2cb2df7d708b849cb5a7bcec74079d6693c6f4c`, matching Gemini's reported artifact. Clean extraction contained 39 files, no unsafe paths, and no MP3/WAV/OGG/FLAC/GRP/SMK binaries. `src/game.js` SHA-256: `96cc7cf3cf348a44c1d0c04a8b292e59f8e7b0862643f2a4580bf35fd9ba1e21`.
- **Independent regression evidence**: Copied `tests/test_local359_active_buffer_source_stop.js` into the downloaded local-358 extraction and ran it unchanged: it failed as expected because `#btn-audio` left 4 active weapon/UI/voice buffer sources. In the local-359 extraction, `node --check src/game.js` passed; `node tests/run_all.js` passed 29/29 plus `BOOT_SMOKE=PASS` both without audio variables and with `CESP_ZIP_PATH` pointing to the CC-BY-NC CESP archive.
- **Code review**: `SFX.playCustom()` now registers all started buffer sources in `activeBufferSources`, removes them on `onended`, and the central stop methods cover mute, master/SFX volume zero, pause menu, and match restart. The new unit test uses Node VM mocks; it proves the state transitions in that harness, not audible output in a real browser.
- **Follow-up finding for local-360**: `SFX.stopBgm()` currently delegates to `stopAllPlayback(false)`. The live soundtrack selector calls `stopBgm()` before starting the next track, so changing BGM also stops any in-flight weapon/UI/voice source. Add a failing regression on local-359 and keep the global stop behavior on mute, pause, and restart while making BGM-only transitions leave active SFX intact.
- **Host Chrome (`127.0.0.1:4175`, extracted local-359)**: Loaded the page, selected Free Training, launched a match, and clicked the SCV training control through Chrome's UI. Minerals changed 900→850 and supply changed 7/18→8/18. Clicked the audio toggle off and on; it returned to the enabled state. This verifies page startup and those controls in host Chrome, not physical hover or acoustic output.
- **Console and pointer limits**: The DevTools Console panel showed `0 messages in console` while its toolbar showed 4 warnings; the temporary server logged repeated `404` requests for Chrome's `/.well-known/appspecific/com.chrome.devtools.json` probe, but the warning count was not conclusively attributed. No `/favicon.ico` request was observed. Treat the console as not fully cleared. Physical mouse-only edge hover (`isTrusted=true`, `buttons=0`), HUD hover isolation, and actual audio playback remain **UNVERIFIED**.
- **Build evidence**: Gemini reports two deterministic builds. The local-359 ZIP and repository do not include `pack_0703f67.py`, so Codex did not independently reproduce those build hashes.
- **Overall Replication Goal**: Remains **in progress (< 100%)**; original audio and `.grp`/`.smk` art remain missing.

## local-357 (2026-12-05, based on `CokeStarCraft-main-local-356-codex-reviewed.zip`, commit `b83faa6bdfb454c5f0814dee7042c7796e1f880e`)
- **Restorable Baseline**: `repo_backup_local356_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-356-codex-reviewed.zip`, SHA-256 `cdbd58489d90148e0e32feb7252043214493be84a7a805b42be88458fea3f291`, 36 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local355_codex_reviewed/`) preserved untouched.
- **Host Chrome DevTools Console & Autoplay Fix (`src/game.js`, `index.html`)**:
  - **Root Cause Fixed (18× Chrome AudioContext Warnings on Hard Refresh)**: On page load, `restoreLocalAssetsFromDb()` restored 18 cached audio rows from IndexedDB and called `SFX.loadLocalAudioFile()` → `SFX.unlock()` → `new AudioContext()` before any user gesture. Added `SFX.hasUserGesture`, `SFX.pendingAudioDecodes`, and `SFX.flushPendingAudioDecodes()`, passing `deferAudioContext: !SFX.hasUserGesture` during startup restore so **0** `AudioContext` instances are created or resumed before the first real user gesture while preserving full pool counts, metadata, and provenance audit records immediately on reload. On the first user gesture (`SFX.unlock()`), `AudioContext` is created/resumed once and all deferred buffers decode cleanly in place.
  - **Root Cause Fixed (`/favicon.ico` 404 Error)**: Added an inline SVG `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,...">` in `index.html` `<head>` (0 external requests, 0 binary files).
- **Honest Start Menu Copy (`index.html`)**:
  - Removed overstated claims (`48 项预渲染原画 · 三族完整版`, `三族专属配乐`, `原版微操全实装`) and replaced them with audit-grounded status explicitly noting procedural pixel approximations, missing Blizzard original BGM/SFX/`.grp`/`.smk` assets (empty slots silent by default), and ongoing verification of experimental mechanics.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `tests/test_local357_audio_gesture_favicon_copy.js` failed before fix (`index.html must include an inline SVG data-URI favicon to prevent /favicon.ico 404`) and PASS after fix (0 AudioContext created/resumed on 18-row startup restore, 1 creation + 1 resume + 18 deferred decodes on user gesture); `node tests/run_all.js` passed all 27 test runs (`test_local357`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH`/`MARINE_ZIP_PATH` pointing to the attached community voice ZIPs, plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-357`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome hard-refresh DevTools console verification, acoustic playback, and physical mouse hover edge-scroll `isTrusted=true && buttons=0` remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-358 (2026-12-05, based on `local-357`)
- **Restorable Baseline**: `repo_backup_local357/` (exact copy of `local-357`, ZIP SHA-256 `e4dc23e51992165ee1f08b7ac0698b3b25f7641a8b8a000bfd14469336ef3eb8`, 37 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local356_codex_reviewed/`) preserved untouched.
- **Non-Stacking Local Audio Import / Preview / Mute / Pause / Restart Lifecycle (`src/game.js`)**:
  - Added `SFX.stopPreviewAudio()`, `SFX.stopActiveVoice()`, and `SFX.stopAllPlayback(clearBgmRef)`.
  - Fixed BGM preview vs. in-game BGM stacking: `SFX.previewBgmSlot()` now pauses active `customBgmAudio` before starting `previewAudio`, and `SFX.syncCustomBgm()` stops `previewAudio` when resuming in-game BGM and respects `masterVol > 0 && bgmVol > 0`.
  - Fixed mute / zero-volume / pause / restart audio leaks: `SFX.previewSfxSlot()` now honors `enabled`, `masterVol > 0`, and `sfxVol > 0`; `SFX.setMixVolumes()` pauses active BGM/preview when effective volume is `0`; `openGameMenu()` pauses all active playback; `initMatch()` stops all active voices, preview audio, and previous BGM cleanly on restart; `clearLocalAssets()` and `stopBgm()` delegate to `stopAllPlayback()`.
  - Preserved `local-357` zero-AudioContext-before-user-gesture startup gating, inline SVG favicon, and honest start menu copy.
- **Audio & Original Asset Boundary**:
  - Tested CESP community voice pipeline within its `CC-BY-NC-4.0` scope via `CESP_ZIP_PATH`; Marine mirror never bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` / Synthetic**: `node --check src/game.js` PASS; `tests/test_local358_audio_lifecycle_nonstacking.js` failed before fix (`SFX.stopAllPlayback() must exist`) and PASS after fix; `node tests/run_all.js` passed all 28 test runs (`test_local358`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` pointing to the `CC-BY-NC-4.0` CESP archive, plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-358`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome playback audibility, DevTools console, and physical mouse hover edge-scroll `isTrusted=true && buttons=0` remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-359 (2026-12-05, based on `local-358` after Codex independent review)
- **Restorable Baseline**: `repo_backup_local358/` (exact copy of `local-358`, ZIP SHA-256 `f505e6ce1f4c7f5ad2bbdc4d25b30311b4650f7ecd311d931d2736c49241812f`, 38 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local357/`) preserved untouched.
- **Codex Review Defect Fixed — Centralized Tracking & Immediate Stop of All Active `AudioBufferSourceNode`s (`src/game.js`)**:
  - **Root Cause**: `SFX.playCustom()` previously tracked only `activeVoiceSource`; in-flight weapon and UI `AudioBufferSourceNode`s were untracked, so `stopAllPlayback()`, mute toggles (`#btn-audio` / `Ctrl+S`), zeroing volume (`#vol-slider` / `setMixVolumes(_, 0)`), `openGameMenu()`, and `initMatch()` could not immediately stop currently playing weapon/UI SFX or voices.
  - **Fix**: Added `SFX.activeBufferSources` (`Set`), registered every `AudioBufferSourceNode` started by `SFX.playCustom()` with `onended` cleanup, added `SFX.stopActiveBufferSources()`, `SFX.setEnabled(nextEnabled)`, and `SFX.setMasterVolume(vol01)`, and routed `SFX.stopAllPlayback()`, `SFX.setMixVolumes()`, `#btn-audio`, `Ctrl+S`, `#vol-slider`, `openGameMenu()`, and `initMatch()` through centralized playback stop control.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope & Evidence Honesty (Strict Separation)**:
  - **Node `vm` Unit-Test Harness (NOT a real browser user gesture)**: Direct `SFX.unlock()` calls inside Node tests are unit-test harness setup, NOT proof of a real browser `isTrusted=true` user gesture. `node --check src/game.js` PASS; `tests/test_local359_active_buffer_source_stop.js` failed before fix (`Muting via #btn-audio must immediately stop ALL in-flight weapon/UI/voice nodes (remaining=4)`) and PASS after fix; `node tests/run_all.js` passed all 29 test runs (`test_local359`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-359`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` user gestures, DevTools console, acoustic playback, and physical mouse hover edge-scroll `isTrusted=true && buttons=0` remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-360 (2026-12-05, based on `CokeStarCraft-main-local-359-codex-reviewed.zip`)
- **Restorable Baseline**: `repo_backup_local359_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-359-codex-reviewed.zip`, SHA-256 `bc5cf70c0aa9a6354c1fb1e0488dd2044a2a599fc966ae559fbc6cb621a294d7`, 39 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local358/`) preserved untouched.
- **Codex Review Regression Fixed — Isolated BGM Track Switching (`src/game.js`)**:
  - **Root Cause**: `SFX.stopBgm()` previously called `this.stopAllPlayback(false)`, causing in-game BGM track switching (`stopBgm()` → `startBgm()`) to inadvertently kill in-flight weapon SFX, UI SFX, and unit voices.
  - **Fix**: Scoped `SFX.stopBgm()` strictly to BGM (`bgmTimer`, `stopPreviewAudio()`, and pausing `customBgmAudio`) without stopping `activeBufferSources`. Preserved global `stopAllPlayback()` / `stopActiveBufferSources()` across mute (`#btn-audio` / `Ctrl+S`), master/SFX volume zeroing (`#vol-slider` / `setMixVolumes(_, 0)`), pause menu (`openGameMenu()`), and match restart (`initMatch()`).
  - Verified `finishMatch(true)` / `finishMatch(false)` stop BGM cleanly and wired optional `playCustom('victory')` / `playCustom('defeat')` in `victoryFanfare()` / `defeatFanfare()` (strictly silent when unimported & `allowSynthFallback = false`).
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test Harness (NOT a real browser user gesture / NOT acoustic audibility)**: `node --check src/game.js` PASS; `tests/test_local360_bgm_switch_isolated.js` failed before fix (`Switching BGM must NOT stop in-flight weapon/UI/voice nodes (remaining=0)`) and PASS after fix; `node tests/run_all.js` passed all 30 test runs (`test_local360`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-360`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` user gestures, DevTools console, acoustic audibility, and physical mouse hover edge-scroll `isTrusted=true && buttons=0` remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-361 (2026-12-05, based on `CokeStarCraft-main-local-360.zip`)
- **Restorable Baseline**: `repo_backup_local360/` (exact copy of `CokeStarCraft-main-local-360.zip`, SHA-256 `86e40f0a739fe9c57cb6d7ee9c96f53284524609b08f984b0457e80abbe9d92b`, 40 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local359_codex_reviewed/`) preserved untouched.
- **Codex Review Endgame Regression Fixed (`src/game.js`)**:
  - **Root Cause**: After `local-360` correctly scoped `SFX.stopBgm()` to BGM only, `finishMatch(victory)` still called only `SFX.stopBgm()`, leaving pre-endgame in-flight weapon/UI/unit voice `AudioBufferSourceNode`s playing over `victoryFanfare()` / `defeatFanfare()`.
  - **Fix**: Updated `finishMatch(victory)` to call `SFX.stopBgm(); SFX.stopAllPlayback(false);` right before `victoryFanfare()` / `defeatFanfare()`, cleanly stopping BGM and all pre-endgame SFX/voice nodes while keeping mid-match BGM switching (`SFX.stopBgm()` → `SFX.startBgm()`) isolated from active SFX/voice nodes.
  - Added node-identity-distinguished regression test `tests/test_local361_finishmatch_audio_isolation.js` verifying both victory and defeat: all pre-endgame nodes (`rifle`, `click`, `voice_marine_what`) are stopped by ID (`n.stopped === true && !activeBufferNodes.has(n)`), empty fanfare slots stay strictly silent (`oscCount === 0`, `activeBufferNodes.size === 0`), and custom fanfare test buffers leave only the newly spawned fanfare node active.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test Harness (NOT a real browser user gesture / NOT acoustic audibility)**: `node --check src/game.js` PASS; `tests/test_local361_finishmatch_audio_isolation.js` failed before fix (`finishMatch(true) must stop pre-endgame node #1 (rifle)`) and PASS after fix; `node tests/run_all.js` passed all 31 test runs (`test_local361`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-361`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` user gestures, DevTools console, acoustic audibility, and physical mouse hover edge-scroll `isTrusted=true && buttons=0` remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-362 (2026-12-05, based on `local-361`)
- **Restorable Baseline**: `repo_backup_local361/` (exact copy of `local-361`, `CokeStarCraft-main-local-361.zip` SHA-256 `ff513cdb9f9502940c45d5d590b69a12acf362618019a62181314a125049f318`, 41 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local361/`) preserved untouched.
- **Map Edge-Scroll & Bottom HUD/Menu Interaction Fixes (`src/game.js`)**:
  - **Root Causes Reproduced Failing-First on Unmodified `local-361`**:
    1. `#top-bar` (`top: 6px; right: 12px; pointer-events: none; gap: 16px`) sits inside the `sy <= 16` top edge-scroll strip, and `'top-bar'` was absent from `EDGE_POINTER_NONE_OVERLAY_IDS`; hovering the gap between resource items passed `document.elementFromPoint()` through to `#game-canvas` and drifted `camY` upward (`700 → 591.168`).
    2. `EDGE_HUD_BLOCK_SELECTOR` matched `.modal` instead of `.sc-modal` (used by all modals in `index.html`) and omitted `#hud-left-wing`, `#hud-center-bay`, `#hud-right-wing`, `.mini-top-btns`, `#portrait-panel`, and `#edge-diag`; `#edge-diag` (`pointer-events: none`) was also missing from `EDGE_POINTER_NONE_OVERLAY_IDS`.
    3. `openGameMenu()`, `closeGameMenu()`, `openHelpModal()`, and `openAssetsModal()` did not dismiss active `#cmd-tooltip` / `#cg-tooltip` (where `#cg-tooltip` has `z-index: 950` above `#overlay-screen` `z-index: 50`) or reset armed `G.edgeScrollCandidate` / `G.edgeScrollSince` / `G.edgeScrollArmed` / `G.drag` / `G.miniDragging`.
  - **Fixes**:
    - Extended `EDGE_HUD_BLOCK_SELECTOR` with `#hud-left-wing`, `#hud-center-bay`, `#hud-right-wing`, `.mini-top-btns`, `#portrait-panel`, `#edge-diag`, and `.sc-modal`.
    - Added `'top-bar'` and `'edge-diag'` to `EDGE_POINTER_NONE_OVERLAY_IDS` and handled always-visible `#top-bar` in `isPointerOverVisibleHudOverlay()` fallback mode.
    - Added `hideHudTooltips()` and `resetEdgeScrollAndDragState()` and invoked them across `openGameMenu()`, `closeGameMenu()`, `openHelpModal()`, and `openAssetsModal()`.
  - **New Regression Test**: `tests/test_local362_edge_hud_menu_interaction.js` covering blank map 8-dir synthetic hover (Node `vm` harness, `buttons: 0`, bottom 140ms dwell), all HUD/tooltip/minimap/top-bar/edge-diag/sc-modal hover locks, bottom `T SCV 50` button tooltip & click enqueue with zero camera drift, bottom `#btn-sc-menu` / `#btn-menu-resume` tooltip & edge/drag cleanup, and minimap click jump + `pointerup` release.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`). Community CESP voice pack (`CC-BY-NC-4.0`) and unlicensed Marine/Stim mirror were NOT re-uploaded or mapped into BGM/SFX slots.
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test & Synthetic Harness (NOT real Chrome physical mouse hover / NOT acoustic audibility)**: `node --check src/game.js` PASS; `tests/test_local362_edge_hud_menu_interaction.js` failed on unmodified `local-361` (`camY drifted to 591.168 on top-bar-gap-passthrough`) and PASS after fix; `node tests/run_all.js` passed all 32 exported test runs (`test_local362`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-362`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome physical mouse pure hover `isTrusted=true && buttons=0`, HUD hover lock in real Chrome, DevTools console, and acoustic audibility remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## Codex Independent Verification (`local-361`, 2026-12-06)
- Downloaded ZIP SHA-256 matched `ff513cdb9f9502940c45d5d590b69a12acf362618019a62181314a125049f318`; 41 files, no media binaries.
- `node --check src/game.js` and `node tests/run_all.js` passed 31/31 runs plus Node VM boot smoke in a clean extraction and the synchronized repository, both without audio variables and with the existing CESP archive.
- Reproduced the pre-fix failure on the unmodified local-360 archive: `finishMatch(true) must stop pre-endgame node #1 (rifle)`.
- Real host Chrome, physical hover, and audible output remained **UNVERIFIED**.

## Codex Independent Verification (`local-362`, 2026-12-06)
- Downloaded ZIP SHA-256 matched `5d244cd881c3c1652f75f15d4ca86e6a1605c5fdebdac080c05af8f92c64fdf0`; 42 files, no media binaries or unsafe archive paths.
- `node --check src/game.js` passed. `node tests/run_all.js` passed 32/32 runs plus Node VM boot smoke on a clean extraction and the synchronized repository, both without audio variables and with the existing CESP archive.
- Reproduced the new test failure on the unmodified local-361 baseline: HUD camera lock drifted to `591.168` for `top-bar-gap-passthrough`. Reviewed the source diff; it adds HUD overlay coverage, top-bar pointer-event fallback, and tooltip/drag reset on menu/modal transitions.
- Gemini's edge/HUD checks are Node VM synthetic events. Real host Chrome, physical hover, and direct bottom-menu interaction remain **UNVERIFIED**.

## local-363 (2026-12-05, based on `CokeStarCraft-main-local-362-codex-reviewed.zip`)
- **Restorable Baseline**: `repo_backup_local362_codex_reviewed/` (exact copy of `CokeStarCraft-main-local-362-codex-reviewed.zip`, SHA-256 `551aef5c65023f0975a89e216ff5d3c8fc911eece14054a08d76f12e28994bba`, Codex commit `08f642b`, branch `codex/local350-audit`, 42 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local361/`) preserved untouched.
- **User-Owned Local Audio Import, Categorization, Preview & Stop Lifecycle Fixes (`src/game.js`, `index.html`)**:
  - **Root Causes Reproduced Failing-First on Unmodified `local-362`**:
    1. `LOCAL_AUDIO_SLOTS` listed only 49 slots, omitting 14 routed SFX/UI/endgame slots (`scan`, `cloak`, `heal`, `matrix`, `irradiate`, `swarm`, `plague`, `consume`, `stasis`, `order`, `error`, `alert`, `victory`, `defeat`), preventing manual single-slot import and UI preview for those slots.
    2. `UI_SFX_KEYS` and `matchOriginalAudioSlot()` omitted `'victory'` and `'defeat'`, so `classifyAudioSlotCategory('victory')` returned `'unknown'` and `victory.wav` / `defeat.wav` failed to auto-map on batch import.
    3. Closing `#modal-assets` via `#btn-assets-close` or `Esc` did not stop active `SFX.previewAudio` or active preview `AudioBufferSourceNode`s (`SFX.activeBufferSources`), leaking preview playback after closing the asset modal.
    4. `renderAssetsModal()` empty-state status banner still referenced `"占位提示音"` instead of accurately stating silence (`allowSynthFallback=false`).
  - **Fixes**:
    - Expanded `LOCAL_AUDIO_SLOTS` from 49 to **63** slots (covering all 3 BGM, all 27 weapon/ability SFX, all 8 UI/endgame SFX, and all 25 unit voice pools) and updated `index.html` tab label (`63槽+多语音池`).
    - Added `'victory'` and `'defeat'` to `UI_SFX_KEYS` and `matchOriginalAudioSlot()` (strictly after the `voice_*` guard so unit voices never cross-slot into `victory`/`defeat`).
    - Wired `SFX.stopPreviewAudio(); SFX.stopActiveBufferSources();` into both `#btn-assets-close` and `Esc` closing `#modal-assets`.
    - Updated `renderAssetsModal()` status copy to accurately reflect silent unloaded slots (`allowSynthFallback=false`).
  - **New Regression Test**: `tests/test_local363_user_audio_import_lifecycle.js` covering 63-slot coverage, 4-category classification & filename mapping + anti-cross-slot isolation, batch import → IndexedDB persistence → deferred restore (0 `AudioContext` pre-gesture) → `unlock()`/`flushPendingAudioDecodes()`, missing-slot silence, and modal-close preview stop.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`). Community CESP voice pack (`CC-BY-NC-4.0`) was tested only within unit voice scope; unlicensed Marine/Stim mirror was NOT re-uploaded or bundled.
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test & Synthetic Harness (NOT real Chrome user gesture / NOT acoustic audibility / NOT physical hover)**: `node --check src/game.js` PASS; `tests/test_local363_user_audio_import_lifecycle.js` failed on unmodified `local-362` (`victory must classify as ui_sfx`) and PASS after fix; `node tests/run_all.js` passed all 33 exported test runs (`test_local363`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-363`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` user gestures, physical mouse hover `isTrusted=true && buttons=0`, DevTools console, and real acoustic audibility remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-364 (2026-12-05, based on `local-363`)
- **Restorable Baseline**: `repo_backup_local363/` (exact copy of `local-363`, `CokeStarCraft-main-local-363.zip` SHA-256 `f5c57f5a75ef00f2ae5f1795c521e411488d98ddd1dd2399d3aef013128f51e9`, 43 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local363/`) preserved untouched.
- **Unit Walking / Shooting / Death Animation & Gameplay State Linkage Fixes (`src/game.js`)**:
  - **Root Causes Reproduced Failing-First on Unmodified `local-363`** (using explicitly labeled `test_fixture_non_original` fixtures; 0 Blizzard sprites):
    1. `fireWeapon()` triggered `startEntityAttackAnimation(attacker)` and emitted muzzle flash particles BEFORE checking Protoss Disruption Web (`G.dwebs`), causing ground units/buildings disabled inside Disruption Web to play shooting animations and muzzle flashes.
    2. `updateSimulation()` and `resolveUnitAnimationState()` did not freeze animation clocks under Arbiter Stasis Field (`stasisTimer > 0`) or Ghost Lockdown (`lockdownTimer > 0`), allowing `recoil`/`attackAnimTime` and `idle`/`walk` frames to keep advancing while hard-CC'd.
    3. Zerg Burrow / Unburrow toggles (`zergling`, `hydralisk`, `lurker`) did not clear `attackAnimActive`, `attackAnimTime`, `recoil`, or `movedThisTick`.
    4. Suicide units (`scourge`, `infested`) set `attacker.hp = 0` directly in `fireWeapon()` without pushing a `G.deathAnims` entry, skipping death sprite playback on self-detonation.
  - **Fixes**:
    - Moved Disruption Web check in `fireWeapon()` ahead of `startEntityAttackAnimation(attacker)` and muzzle flash emission.
    - Froze `recoil`/`attackAnimTime` updates in `updateSimulation()` and forced `moving = false`, `stride = 0`, and frozen `idle` frame in `resolveUnitAnimationState()` whenever `stasisTimer > 0 || lockdownTimer > 0`.
    - Reset `attackAnimActive`, `attackAnimTime`, `recoil`, and `movedThisTick` on Burrow/Unburrow toggle.
    - Pushed `G.deathAnims` (with `attacker._deadFx = true`) on suicide unit detonation in `fireWeapon()`.
  - **New Regression Test**: `tests/test_local364_anim_gameplay_linkage.js` (strictly `test_fixture_non_original` fixtures; `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`). Community CESP voice pack (`CC-BY-NC-4.0`) tested only within unit voice scope; unlicensed Marine/Stim mirror NOT re-uploaded or bundled.
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test & Synthetic Harness (NOT real Chrome / NOT acoustic audibility / NOT physical hover)**: `node --check src/game.js` PASS; `tests/test_local364_anim_gameplay_linkage.js` failed on unmodified `local-363` (`Unit inside Disruption Web must NOT start attackAnimActive`) and PASS after fix; `node tests/run_all.js` passed all 34 exported test runs (`test_local364`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-364`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` gestures, physical mouse hover `isTrusted=true && buttons=0`, DevTools console, visual rendering, and real acoustic audibility remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-365 (2026-12-05, based on `local-364` + Codex independent review)
- **Restorable Baseline**: `repo_backup_local364/` (exact copy of `local-364`, `CokeStarCraft-main-local-364.zip` SHA-256 `05ba0fe2d0580a2604e4191538747a31694e76f375e4fcae28090b2149d40bf5`, 44 files, 0 forbidden media). Codex independently verified `local-364` (`node --check` + 34/34 tests + `BOOT_SMOKE` in both no-audio and CESP environments). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local364/`) preserved untouched.
- **Fixes (`index.html`, `src/game.js`)**:
  - **Codex Review Finding — Initial `#original-audio-status` HTML Copy (`index.html`)**: Replaced stale initial HTML (`0/49 核心槽` / `"未载入槽位仅为占位提示音"`) with honest initial silence copy (`0/63 核心槽` / `"未载入槽位保持静音，allowSynthFallback=false，不使用合成音冒充"`), matching runtime `renderAssetsModal()`.
  - **Building Animation & Gameplay State Linkage (`src/game.js`)**:
    - Updated `resolveBuildingAnimationState(e)` to freeze `idle` frame progression (`frameIdx = 0`) when a building is unpowered (`!isBuildingPowered(e)`), under construction (`e.underConstruction`), or in Stasis (`e.stasisTimer > 0`), and suppress `attackPlaying` when unpowered or under construction.
    - Updated Terran `bunker` firing in `updateBuilding()` to orient `b.angle`, `b.turretAngle`, and `b.renderAngle` toward the target so directional `attack` sprite sheets face the enemy.
  - **New Regression Test**: `tests/test_local365_html_copy_and_building_anim.js` (failing-first on unmodified `local-364` → PASS on `local-365`; strictly `test_fixture_non_original` fixtures; `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`). Community CESP voice pack (`CC-BY-NC-4.0`) tested only within unit voice scope; unlicensed Marine/Stim mirror NOT re-uploaded or bundled.
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test & Synthetic Harness (NOT real Chrome / NOT acoustic audibility / NOT physical hover)**: `node --check src/game.js` PASS; `tests/test_local365_html_copy_and_building_anim.js` failed on unmodified `local-364` (`Initial index.html #original-audio-status must NOT claim 占位提示音`) and PASS after fix; `node tests/run_all.js` passed all 35 exported test runs (`test_local365`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-365`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` gestures, physical mouse hover `isTrusted=true && buttons=0`, DevTools console, visual rendering, and real speaker output remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## local-366 (2026-12-05, based on `local-365`)
- **Restorable Baseline**: `repo_backup_local365/` (exact copy of `local-365`, `CokeStarCraft-main-local-365.zip` SHA-256 `0cbd9fea8192d5c8bc6250e902d34bbc633677aa5998eb14f093e35ced3d0e34`, 45 files, 0 forbidden media). All prior baselines (`baseline/v329.html`, `repo_0703f67/`, `repo_backup_edge1/`, `repo_backup_local331/`..`repo_backup_local365/`) preserved untouched.
- **CESP Community Voice Unit Selection/Command Feedback & Edge-Scroll/Minimap Interaction Fixes (`src/game.js`)**:
  - **Root Causes Reproduced Failing-First on Unmodified `local-365`** (tested with real 116-clip CC-BY-NC-4.0 `StarCraftCommunityVoices-for-Gemini-20261205.zip` via `CESP_ZIP_PATH`, 0 audio bytes bundled):
    1. Single-clicking a player unit on the map (`canvas` `pointerup`) never called `playRadioQuote(clicked)`, so imported CESP community unit voices (`scv`, `firebat`, `medic`, `tank`, `vessel`, `battlecruiser`) were never requested on single-click selection (`calls=[{"key":"click","res":false}]`).
    2. `SFX._lastOrderVoiceTs` initialized to `0` suppressed the first `SFX.order()` unit voice when `performance.now() < 1100`.
    3. Active keyboard arrow-key panning did not suppress opposing-edge mouse edge-scroll, allowing cursor resting on the opposite edge to fight/cancel arrow-key panning.
    4. Clicking `#minimap-canvas` (`handleMinimap`) did not dismiss active `#cmd-tooltip` / `#cg-tooltip` or clear armed `G.edgeScrollCandidate` / `G.edgeScrollSince` / `G.edgeScrollArmed`.
  - **Fixes**:
    - Wired `if (clicked.team === TEAM_PLAYER && !clicked.def.isBuilding) playRadioQuote(clicked);` into `canvas` `pointerup` single-click selection and initialized `SFX._lastOrderVoiceTs = -2000`.
    - Added `_keyPanning` suppression to `_canEdge` (`blockedBy: 'key-pan'`) in `updateSimulation()`.
    - Called `hideHudTooltips()` and reset `G.edgeScrollCandidate`/`G.edgeScrollSince`/`G.edgeScrollArmed` in `handleMinimap()`.
  - **New Regression Test**: `tests/test_local366_cesp_voice_selection_and_edge_interaction.js` verifying every CESP pack (`sc_scv`, `sc_firebat`, `sc_medic`, `sc_tank`, `sc_vessel`, `sc_battlecruiser`, `sc_terran`, `sc_kerrigan`) stays strictly in `voice_*` slots with `CC-BY-NC-4.0` provenance and 0 cross-slot into BGM/weapon/UI SFX, confirms single-click selection + command feedback request matching unit voice slots, and verifies keyboard-pan edge suppression + minimap tooltip/edge cleanup.
- **Audio & Original Asset Boundary**:
  - Zero MP3/WAV/OGG/GRP/SMK files bundled into Canvas HTML, source ZIP, or Git; IndexedDB untouched; `SFX.allowSynthFallback = false`.
  - Original Blizzard Terran/Protoss/Zerg BGM, weapon/combat SFX, UI SFX, remaining unit voices, and `.grp`/`.smk` sprites/portraits remain missing (`verifiedOriginalAudioRecords = 0`, `verifiedOriginalSpriteRecords = 0`, `originalBlizzardSpritesComplete = false`).
- **Verification Scope (Strict Separation)**:
  - **Node `vm` Unit-Test & Synthetic Harness (NOT real Chrome / NOT real speaker output / NOT physical hover)**: `node --check src/game.js` PASS; `tests/test_local366_cesp_voice_selection_and_edge_interaction.js` failed on unmodified `local-365` (`Single-clicking scv on map must request imported voice_scv_* slot`) and PASS after fix; `node tests/run_all.js` passed all 36 exported test runs (`test_local366`..`test_local335` + 3× `test_0703f67_edge.js`) + boot smoke BOTH without audio env vars AND with `CESP_ZIP_PATH` (`CC-BY-NC-4.0`), plus clean `/tmp` unzip execution; 2× deterministic `pack_0703f67.py` builds identical with 0 forbidden media files.
  - **Real Host Chrome (`local-366`)**: **UNVERIFIED** (MicroVM sandbox has no host Chrome; real Chrome `isTrusted=true` gestures, physical mouse hover `isTrusted=true && buttons=0`, DevTools console, visual rendering, and real speaker output remain **UNVERIFIED**).
  - **Overall Replication Goal**: Remains **in progress (< 100%)**.

## Codex Independent Verification (local-366, 2026-12-06)
- Downloaded `CokeStarCraft-main-local-366.zip` from the active Gemini conversation and independently verified SHA-256 `49ddb2ad1e8522178f5793c00898684a816144d5f168031ac8d7bf2a9a70e944`, 965,337 bytes, 46 entries, ZIP CRC PASS, and zero bundled MP3/WAV/OGG/FLAC/OPUS/MIDI/GRP/SMK files.
- Reviewed the local-365 → local-366 source diff: only `src/game.js`, `index.html`, `docs/progress.md`, and the new `tests/test_local366_cesp_voice_selection_and_edge_interaction.js` changed. No blocker found in the added selection voice, arrow-key pan, or minimap cleanup logic.
- Independently ran `node --check src/game.js` and `node tests/run_all.js` in the clean extraction: 36/36 exported runs PASS plus `BOOT_SMOKE=PASS`, both with no audio environment variables and with the local CC-BY-NC-4.0 CESP archive.
- Copied the local-366 regression test into a clean local-365 extraction and reproduced the reported pre-fix failure (`Single-clicking scv on map must request imported voice_scv_* slot`); the same test passes on local-366. The test uses mocked decoded buffers, so it verifies metadata mapping and call routing, not real MP3 decoding or audible output.
- Real host Chrome, physical pointer hover, and speaker audibility remain **UNVERIFIED**. Original Blizzard BGM, weapon/UI SFX, sprites, and portraits remain missing; goal remains **in progress (< 100%)**.
