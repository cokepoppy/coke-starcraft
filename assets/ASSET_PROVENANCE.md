# Asset provenance ledger

> **声明**：本仓库不包含任何暴雪（Blizzard Entertainment）原版版权音频或美术二进制。以下社区语音包来自 PeonPing/og-packs CESP 清单（`StarCraftCommunityVoices-for-Gemini-20261205.zip`，SHA-256 `03658dfb9d77af9e18e68eb0633f75ae86ee437558b0a1cb389d8dfe16815828`），各包 `openpeon.json` 均声明 **`CC-BY-NC-4.0`**（顶层仓库脚本/文档含 MIT `LICENSE`，具体音频归属与非商业约束以各包 `openpeon.json` 的 `CC-BY-NC-4.0` 为准），**仅用于非商业测试**，属于补充性社区单位语音素材，**不是**暴雪原版完整音频，不含原版 BGM，也不含战斗/UI SFX。

## 1. 已核对社区 CESP 语音包明细（8 包 / 116 个 MP3，清单条目引用 112 个唯一 MP3 + `sc_terran/sounds/` 4 个未列入清单 MP3）

| Pack ID | Display Name | Author (openpeon.json) | License | Manifest Sound Refs | Mapped Pool(s) | Permitted Role |
|---|---|---|---|---:|---|---|
| `sc_battlecruiser` | StarCraft Battlecruiser | `garysheng` | `CC-BY-NC-4.0` | 16 | `voice_battlecruiser*` | 仅非商业测试 · 社区单位语音池 |
| `sc_firebat` | StarCraft Firebat | `kschmidtjr1` | `CC-BY-NC-4.0` | 17 | `voice_firebat*` | 仅非商业测试 · 社区单位语音池 |
| `sc_kerrigan` | Sarah Kerrigan (StarCraft) | `garysheng` | `CC-BY-NC-4.0` | 16 | `voice_community_kerrigan*` | 仅非商业测试 · 社区单位语音池（Ghost 回退） |
| `sc_medic` | StarCraft Medic | `kschmidtjr1` | `CC-BY-NC-4.0` | 16 | `voice_medic*` | 仅非商业测试 · 社区单位语音池 |
| `sc_scv` | StarCraft SCV | `harrymunro` | `CC-BY-NC-4.0` | 20 | `voice_scv*` | 仅非商业测试 · 社区单位语音池 |
| `sc_tank` | StarCraft Siege Tank | `kschmidtjr1` | `CC-BY-NC-4.0` | 16 | `voice_tank*` | 仅非商业测试 · 社区单位语音池 |
| `sc_terran` | StarCraft Terran (All Units) | `workdd` | `CC-BY-NC-4.0` | 17 (+4 未列清单 MP3) | `voice_community_terran*` | 仅非商业测试 · 社区人族单位语音池（含 `Absolutely.mp3`、`IReadYou.mp3` 等，严禁进入 `bgm_*` / `ready` / 战斗 SFX） |
| `sc_vessel` | StarCraft Science Vessel | `workdd` | `CC-BY-NC-4.0` | 9 | `voice_vessel*` | 仅非商业测试 · 社区单位语音池 |

- 注：`sc_terran/sounds/` 中有 4 个 MP3 未写入 `sc_terran/openpeon.json`（`DoneAndDone.mp3`、`IReadYou.mp3`、`OrdersCapn.mp3`、`OrdersReceived.mp3`）；自 `local-338` 起统一按 `user_local_cesp_folder` 归入 `voice_community_terran*` 并继承 `sc_terran` 的 `CC-BY-NC-4.0` / `workdd` 归属元数据，绝不回落至 `matchOriginalAudioSlot` 误入 BGM 或 SFX 槽。

## 2. 原版暴雪资产状态（缺失 / 未完成）

| Asset Category | Origin | License / Permitted Use | Status |
|---|---|---|---|
| 原版三族 BGM（Terran / Protoss / Zerg） | 未载入 | 需用户本机合法来源 | **缺失 / 未完成**（不以 CESP 或合成音冒充） |
| 原版武器/战斗与 UI SFX | 未载入 | 需用户本机合法来源 | **缺失 / 未完成**（不以 CESP 或合成音冒充） |
| 原版 41 兵种完整语音 | 未载入 | 需用户本机合法来源 | **缺失 / 未完成**（当前社区包仅覆盖 6 个明确单位 + 2 个社区补充池，非原版完整 41 兵种） |
| 原版逐帧 `.grp` 精灵与 `.smk` 动态肖像 | 未载入 | 需用户本机合法来源 | **缺失 / 未完成** |

- **版权核查记录（2026-12-05，`local-341`）**：经核对暴雪官方版权声明（`https://www.blizzard.com/legal/5515ca11-1c96-42a0-b853-e7876a0d19bf/copyright-notices`）与法律 FAQ（`https://www.blizzard.com/legal/28d5ebbf-c245-4408-8ba9-043dd5f056bf/faq-prawny`），《星际争霸：母巢之战》（©1998 Blizzard Entertainment, Inc. All rights reserved）原版 BGM、战斗/UI 音效、41 兵种语音、`.grp` 精灵及 `.smk` 肖像均为暴雪专有版权资产，未以可再分发开源许可发布。本项目绝不下载、捆绑或再分发未经授权的游戏文件，也不以社区 CESP 语音、合成音或测试夹具冒充原版；仅提供本地导入、防串槽分类、试听与 SHA-256 审计管线，待用户在自己本机导入合法自持原版副本。

- **机枪兵语音测试包核查记录（2026-12-05，`local-345`，未打包进仓库/Canvas/ZIP）**：已核对用户本机测试附件 `StarCraft-Marine-Audio-for-Gemini-local345.zip`（SHA-256 `1bb916cc660752572faf61d1fa54d32126a23eef60cbdc06a8db981bba54af4d`），含 18 段 MP3 与 `manifest.json`（来源镜像 `https://open2world.tistory.com/46`；18/18 SHA-256 与清单逐字节一致：`voice_marine_pissed` ×7、`voice_marine_ready` ×1、`voice_marine_what` ×4、`voice_marine_yes` ×4、`stim` ×2；其中 `TMaPss05.mp3` 与 `TMaRdy00.mp3` 镜像哈希相同 `3868567423fa8919...`）。清单明确声明音频归 Blizzard 所有且**未授予再分发许可**，仅限用户本机个人非商业测试，**绝不内嵌至 Canvas HTML、源码 ZIP 或 Git**；在导入审计中保持 `provenanceStatus: 'unverified_local'` 与 `verifiedOriginalAudioRecords: 0`。

- **第三方声板仓库排除记录（2026-12-05，`local-348`）**：`pmaoui/starcraft-soundboard` 虽含 644 段原游戏音频，但仓库明确标注 StarCraft 声音归 Blizzard 所有且**未授予再分发许可**；本项目严格**不下载、不上传、不捆绑进 Canvas/源码 ZIP/Git**，亦不将其宣称为开源授权原版包。
