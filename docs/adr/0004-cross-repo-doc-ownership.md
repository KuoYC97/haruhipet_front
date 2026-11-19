# 後端開放 AI 寫作後的跨 repo 文件歸屬：文件靠近維護者

**背景**：2026-09-08 以前，AI 協作只在前端進行，`CLAUDE.md` 明文禁止修改後端程式碼（§工具範圍「後端邊界」），後端問題一律「記錄到 `docs/backend-todo.md`，結束，不深究」。這造成所有後端相關文件（待辦清單、Entity 慣例、全系統 DBML）都堆在前端 repo——不是因為它們屬於前端，是因為只有前端寫得進去。

同日起後端 repo（`haruhipet_erp_backend`）開放 AI 寫作，這個前提消失，文件位置必須重新分配。

**決定**：分配判準是**文件靠近維護者（寫入頻率高的一方），不是靠近執行者**。讀者跨 repo 唯讀成本低；跨 repo 寫入則會逼出「哪一份才是真的」的問題。

| 文件 | 歸屬 | 維護者是誰 |
|---|---|---|
| `docs/backend-todo.md` | **搬到後端** | 後端 session（修復並在同一 commit 勾掉）。前端只是偶爾新增一列 |
| `docs/adr/0002-entity-ver-updatetime-convention.md` | **搬到後端** | 後端（`@Version`／Auditing 的實作選擇），前端無執行點 |
| `docs/adr/0003-naming-convention.md` | **留前端** | 前端（跨層命名的定案討論在此），後端唯讀遵守。**已由 [ADR 0006](0006-adr-records-decisions-rules-live-in-rules.md) 更新**：規則全文 2026-09-11 抽至 `.claude/rules/naming.md`（仍留前端、後端唯讀），ADR 0003 只剩決策紀錄 |
| `docs/specs/schema.dbml` | **留前端** | 前端（新模組 grill 完就擴充它，是 `spec-format.md` 規格產出鏈的產物），後端照它建表。（2026-09-18 依 [ADR 0007](0007-drop-schema-dbml-one-file-per-module.md) 刪除，改為每模組一份 `docs/specs/{module}/{module}.dbml`，歸屬與唯讀規則不變） |
| `docs/specs/{module}/{module}.dbml` | **留前端** | 同上，且與 `{module}.md` 是一組，拆開會破壞 `spec-format.md` 的格式定義 |
| `CONTEXT.md` | **留前端** | 前端（`domain-modeling` 觸發時維護），後端命名時參照 |
| `docs/contracts/api-conventions.md` | **後端新建** | 後端。內容是前端 `ApiService`/`QuerySuper`/`EditSuper` 已寫死的約定，過去只存在於前端規則檔，後端 repo 零記錄 |

**兩個配套規則**：

1. **session 分工**：各 repo 各自開 session，不做跨 repo 單一 session。兩個 repo 的上層目錄不是 git repo，在那裡開 session 兩邊的 `CLAUDE.md` 都不會載入，要放根層索引就得放進無法版控的目錄；兩個 repo 也有各自的 GitLab remote 與 CI，commit 本來就不可能跨 repo。
2. **todo 清單的雙向寫入例外**：兩邊 session 對對方 repo 皆唯讀，但前端 session **可新增、修改、刪除後端 `docs/backend-todo.md` 的條目**，後端 session **可新增、修改、刪除前端 `docs/frontend-todo.md` 的條目**，程式碼與其餘文件一律不碰。沒有這個例外，「一方發現另一方的問題」就得靠人工轉貼，流程會斷。

**為什麼不複製兩份**：兩個 repo 沒有共同父 repo，複製只能靠人工同步。而最需要雙邊一致的正是 `ADR 0003`——那份文件自己就記載了「前端路由 `basic` 與後端 `@RequestMapping("/basicsvc")` 對不起來，導致整個模組 API 從一開始就 404」。讓它分歧是最壞的情況。因此一律單邊 SSOT ＋ 另一邊放指標。

**代價，都接受**：後端 session 讀命名規則與 DBML 要跨 repo（相對路徑假設兩個 repo 並列，讀不到就問使用者）；todo 清單有一條雙向的例外，打破「唯讀」的乾淨性。換來的是每份文件只有一個權威位置，且待辦與修復它的 commit 落在同一個 repo。
