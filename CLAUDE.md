# CLAUDE.md

本檔為索引：跨領域規則寫在這裡，其餘依主題寫進 `.claude/`，不兩邊重複。

## Project

HaruhiPet ERP（寵物美容/店務 ERP）。業務詞彙見 `CONTEXT.md`。

**前端**（本 repo）：Angular Standalone 專案。透過 HttpOnly Cookie + JWT 與後端溝通，不在前端處理 Token。

**後端**：Spring Boot + Java，獨立 repo，本機路徑 `../../haruhipet_erp_backend`。操作規則見「工具範圍」。

## 索引

| 主題 | 位置 |
|---|---|
| 命名規則（跨層轉寫表、底線語意、FK 欄位、大小寫、檔名、`app-`／`k-` 前綴、i18n key） | `.claude/rules/naming.md`（唯一權威；決策脈絡見 [ADR 0003](docs/adr/0003-naming-convention.md)） |
| 資料夾結構、繼承基底類別、路由、OnPush | `.claude/rules/architecture.md` |
| TypeScript/RxJS/Template/第三方套件/Tailwind/Clean Code 硬性約束、DI/Model+FormGroup/CVA/API 呼叫慣例 | `.claude/rules/coding-standards.md` |
| 驗證門檻（build/lint/test）、Jest 測試規範、TDD 折衷規則 | `.claude/rules/testing-qa.md` |
| 模組文件組怎麼寫（規格書 A-F、DBML 寫法、dbml／spec 資訊歸屬） | `.claude/rules/spec-format.md` |
| Commit Message 慣例 | `/conventional-commits` skill |
| 業務詞彙表 | `CONTEXT.md`（repo 根目錄） |
| 重大決策紀錄（ADR） | `docs/adr/` |
| 業務文件讀法（探索前先讀哪些、用詞不漂移） | `docs/agents/domain.md` |
| 後端待辦清單（前端發現的後端問題） | 後端 repo `docs/backend-todo.md` |
| 前後端 API 契約（路徑慣例／status 語意／認證機制） | 後端 repo `docs/contracts/api-conventions.md`（唯讀參照） |
| 前端待辦清單（既有技術債、本版不含） | `docs/frontend-todo.md` |
| 模組規格文件與 DBML（寫法見 `spec-format.md`） | `docs/specs/{module}/{module}.md`、`docs/specs/{module}/{module}.dbml` |
| Spec → 前端程式碼產出規則（含 Spec-元件對應表） | `.claude/rules/frontend-develop.md` |

## 開發迴圈與 Skill 組合

**核心迴圈**：`grilling` 補規格缺口 → 依規模分流產出規格（門檻見「任務編排」）→ 開發 → `/code-review`。各階段用什麼見下表；後端範疇問題見「工具範圍」。

下表的 skill 除了標「**限手動**」的，AI 都會在判斷情境符合時自動載入。標「限手動」者其 `SKILL.md` 設了 `disable-model-invocation: true`，**AI 無法主動觸發，只有使用者打斜線指令才會載入**——需要它的時候要自己喊。

| 情境 | Skill/Agent | 說明 |
|---|---|---|
| 前端規格缺口需要多輪確認 | `grilling` | 結構化多輪提問法 |
| 新模組路線圖規劃、跨多 session 大工程 | **限手動** `/wayfinder`（本地 markdown tracker，見 `docs/agents/issue-tracker.md`） | 單一 session 裝不下的規劃，拆成決策票券逐一解 |
| 業務邏輯開發（計算/驗證/狀態轉換） | `tdd` | 先確認 seam，紅→綠循環；CRUD glue code 不適用，見 `testing-qa.md` 的 TDD 折衷規則 |
| Code Review | 原生 `/code-review` skill | 會自動讀本專案 `.claude/rules/*.md`；不與 mattpocock 通用版 `/code-review` 並行 |
| 業務詞彙變動 | `domain-modeling` | 維護 `CONTEXT.md` |
| 遇到報錯／變慢 | `diagnosing-bugs` | 診斷 SOP |
| 選型／技術調查 | `research` | 背景查證，不佔用主對話 |
| 需要人工操作的環境設定 | `wizard` | 產生可跟著做的互動腳本 |
| 定期健檢（建議季度一次） | `codebase-design` | 檢視 `core/super`、`shared/` 深模組設計是否仍合理 |

## 工具範圍

- **後端邊界**（[ADR 0004](docs/adr/0004-cross-repo-doc-ownership.md)）：
  - **讀**：鼓勵查閱後端程式碼與 API 契約（見索引表）核對實際行為——不確定就去讀，不猜測。
  - **寫**：僅 `docs/backend-todo.md` 可新增、修改、刪除條目（記錄規則見該檔案開頭）；其餘後端檔案一律不動。
  - **止**：後端問題（API 異常、格式不符、缺 Entity/資料表）記進該檔即結束，不深究、不自行修補；修復由後端 session 處理。
- **後端 session 的寫入例外**：後端 session 對本 repo 唯讀，唯一例外是可新增、修改、刪除 `docs/frontend-todo.md` 的條目（記錄規則見該檔案開頭）；程式碼與其餘文件一律不動。
- **檔案操作**：僅操作本專案內的檔案，唯一例外見上。
- **指令執行**：`package.json` 既有 scripts 可直接執行；刪除檔案等破壞性操作需先確認；`git push` 一律不由 AI 執行。

## 衝突處理

- `docs/specs/**`、`CONTEXT.md`、本機現有程式碼、使用者對話中的口頭指示，任兩者出現衝突時，每次直接詢問使用者，不預設優先權、不自行判斷取捨。

## 驗證與機密

- 自動化檢查：commit 前由 `.husky/pre-commit` 觸發 `lint-staged`（`lint-staged.config.js`），CI 設定在 repo 上層 `.gitlab-ci.yml`。驗證標準見 `.claude/rules/testing-qa.md`。
- 環境變數與密鑰：讀取 `src/environments/*.ts` 等設定檔時，不將實際密鑰值（API 金鑰、密碼、token）輸出到對話、log 或其他檔案；如需調整設定，只改結構，不揭露既有機密值。

## 任務編排

- **動手前先確認**：任務涉及 5 個以上檔案、橫跨 2 個以上模組，或需要派遣 subagent 時，先列出檔案／拆分清單，經使用者確認後才執行，不可直接跳進實作。`docs/specs/{module}/{module}.md` ＋ `{module}.dbml` 文件組由使用者決定何時產出，寫法見 `.claude/rules/spec-format.md`。
