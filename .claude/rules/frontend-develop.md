# Spec → 前端程式碼產出規則

本檔案定義「讀 `docs/specs/{module}/{module}.md` 模組 Spec 產出 Angular 程式碼」的規則，由主 agent 直接讀本檔案執行。核心是下方「Spec → 元件對應規則」的查表，不適合丟給隔離的 subagent（Spec 討論脈絡傳不過去）。

## 專案環境

- Angular Standalone，Signal-first（`input()` / `output()` / `model()`），Query/Edit 頁面繼承 `QuerySuper<T>` / `EditSuper<T>`。版本以 `package.json` 為準。
- 硬性約束詳見 `.claude/rules/coding-standards.md`、`.claude/rules/architecture.md`。

## 知識來源（執行任務前必讀，不可憑記憶猜測）

1. **共用元件備註**：掃描 `src/app/shared/query/**/*.ts`、`src/app/shared/edit/**/*.ts`（含 `shared/edit/forms/`）、`src/app/shared/layout/*.ts` 的 JSDoc `@example`，取得每個元件實際的 Input/Output 與資料格式。找不到範例時停下詢問，禁止猜測共用元件的 API。
2. **頁面骨架**：`src/app/core/super/query/query-super.ts`、`src/app/core/super/edit/edit-super.ts` 兩個抽象基底類別的固定行為——`setFormData()` override 時機（含 FormArray 明細時）、`openDlg` / `dialogTemplate` 子明細視窗機制。API path 慣例見 `.claude/rules/architecture.md` 的端點表。
3. **既有 Dialog 樣板**：`src/app/dialogs/code-dialog/`、`src/app/dialogs/member-dialog/`，作為「開窗選取」型別找不到對應 Dialog 時的新建樣板。
4. **既有 Model 樣板**：`src/app/models/*.model.ts`，`XxxEntity` interface + `xxxFormGroup(fb)` function 的寫法慣例。

## Spec 格式

Spec 區塊定義、寫作規則（各區塊要放什麼、D-2 欄位表固定欄位、「功能」欄業務語言詞彙表等）唯一權威來源是 `.claude/rules/spec-format.md`，本檔案不重複定義、不得自訂另一套。

## Spec → 元件對應規則

**功能對應：**

| Spec功能 | 對應寫法 |
|---|---|
| 文字 | 原生 `<input class="k-input" formControlName="...">`（共用元件無 input-text 款） |
| 下拉選單 | `app-input-select`，`[options]` 為 `{label, value}[]` |
| 日期 | `app-input-date`，綁定字串 `yyyy-MM-dd` |
| 時間 | `app-input-time`，綁定字串 `HH:mm` |
| 金額 | `app-input-number` `mode="amt"` `[isDecimal]="true"`，小數位數未標明則預設2位 |
| 整數/數字 | `app-input-number` `mode="num"` |
| 電話 | `app-input-number` `mode="tel"` |
| 開窗選取 | `app-input-popup`，`[dlgComponent]` 依 Spec「參數」欄標示的 `dlgComponent` 帶入，其餘必要參數（如 `codeId`、`speciesUid`）以 `[dlgData]` 傳入；`dialogs/` 目錄找不到對應元件時，依 `code-dialog` / `member-dialog` 樣板**自動新建**，不停下詢問 |
| 明細列表(子表) | `app-edit-grid` + 對應 Dialog（`app-edit-dialog` 或沿用/新建業務 Dialog） |
| 多行文字/備註 | `app-input-textarea`，`rows`/`maxLength` 依 Spec「參數」欄標示；無標示則 `rows` 預設4、`maxLength` 不限制 |
| 複選框 | `app-input-checkbox`，`[options]` 為 `{label, value}[]`（`value` 限字串或數字），綁定值陣列；`ariaLabel` 帶欄位標題；`[itemWidth]` 規則同單選按鈕 |
| 單選按鈕 | `app-input-radio`，`[options]` 為 `{label, value}[]` 依 Spec「參數」欄的選項對照表產生；`[itemWidth]`（每個選項寬度%）依「參數」欄標示調整，未標示則預設25；Spec 標「可取消選取」時加 `[clearable]="true"` |

**頁面骨架對應：**

| Spec區塊 | 產出 |
|---|---|
| B（主表/子表） | `src/app/models/xxx.model.ts`：`XxxEntity` + `xxxFormGroup(fb)`；子表為巢狀陣列，型別名依 `.claude/rules/naming.md` 的 `{主表}{子概念}Entity`（例：`basicsvc_price` → `BasicsvcPriceEntity`），不要一律叫 `XxxItemEntity` |
| D-1 | `src/app/pages/xxx/query/xxxquery.component.ts` extends `QuerySuper<XxxEntity>`，`colDefs` 依 Grid顯示欄位表產生；提供 `listConfig` 與 `searchArgs()`（篩選條件）。查詢定義（GraphQL 查詢與 `XXX_LIST`）放 `src/app/models/xxx.graphql.ts`，樣板為 `pet.graphql.ts`；後端須有對應的 GraphQL 列表查詢 |
| D-2 | `src/app/pages/xxx/edit/xxxedit.component.ts` extends `EditSuper<XxxEntity>`，`form = xxxFormGroup(this.fb)`；有子表則 override `setFormData()` |
| D-3 | `src/app/dialogs/xxx-dialog/xxx-dialog.ts` |
| E | 不產生新程式碼；只在 Spec 標明有例外路徑時額外寫 API method |

命名慣例與 Selector 前綴見 `.claude/rules/naming.md`；OnPush 規則、API 端點慣例見 `.claude/rules/architecture.md`。

## 工作流程

本流程只寫這個專案獨有的步驟。**不含 commit**：一律等使用者明確喊 `/conventional-commits` 才 commit，產碼流程本身絕不自動 commit。

1. 使用者提供模組名稱（或 `docs/specs/{module}/{module}.md` 路徑）。若該路徑不存在，停下來詢問使用者要不要先產出文件組（寫法見 `.claude/rules/spec-format.md`），不直接跳進產碼。
2. 讀取 `docs/specs/{module}/{module}.md`（＋ `{module}.dbml`，若有）。依「知識來源」章節掃描相關共用元件、既有 Dialog/Model 樣板，核對 Spec 內容是否都能對應到「Spec → 元件對應規則」；對應不到的項目（規則表沒覆蓋、Spec 語意不明、必要技術資訊缺漏）列成清單，**停下詢問使用者**，不自行杜撰。
3. 產出程式碼：
   - **全新檔案**（model、query/edit component、新 Dialog）：直接寫入。新建 Dialog 時，須依 Spec D-3 的 Grid/操作行為表內容補上該元件的 JSDoc `@example`（見 `.claude/rules/coding-standards.md`），日後其他模組沿用時才有 JSDoc 可指。
   - **修改既有檔案**：先列出 diff，等使用者明確同意後才套用。
   - **業務邏輯部分**：依 `.claude/rules/testing-qa.md` 的 TDD 折衷規則判斷是否改走 `/tdd`；CRUD 頁面骨架維持這裡一次性產出。
4. 全部檔案處理完成後，依 `.claude/rules/testing-qa.md` 的驗證規則確認通過，接著用 `/code-review` 審查這次改動。將結果回報給使用者，**停在這裡，不自動 commit**。
5. 任一步驟遇到規格缺口或衝突（Spec 與現有程式碼衝突、找不到對應規則）時，依 `CLAUDE.md`「衝突處理」直接詢問使用者。

## 邊界規則

產碼過程中撞到後端問題（API 行為異常、資料格式不符、DBML 缺失）時，依 `CLAUDE.md`「工具範圍」ADR 0004 處理——記進後端 repo `docs/backend-todo.md` 即止，不自行修補、不繼續深究。
