# code 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供店家管理者維護系統共用代碼——下拉與開窗選取所需的值域。資料分兩層：「類別」（`code`）是一組代碼的容器，「明細」（`code_item`）是該類別底下的各個選項。其他模組透過類別代碼取得選項，或直接存取明細的代碼字面值。類別以停用取代刪除；明細不再提供時改設為停用，新資料選不到、歷史資料仍可辨識。

## B. 資料結構

見 [code.dbml](./code.dbml)。

## C. 業務規則與邊界情況

1. **類別以停用取代刪除**：`code` 主表不由 UI 觸發實體刪除，改用「停用／啟用」按鈕切換 `status`。
2. **類別停用時，底下明細一律不可選**，不論明細各自的 `status`。
3. **明細可實體刪除，但已被引用者應改設停用**：刪除會使引用它的歷史資料斷鏈或存檔失敗。系統不檢查引用，由操作者判斷。
4. **`seq` 填寫規則**：只在顯示順序有意義的類別填，其餘留 0 由 `name` 排序。

## D. 前端行為需求

### D-1. 查詢頁面：CodeQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| codeId | 類別代碼 | 主要排序(asc) |
| name | 類別名稱 | 無 |

預設只顯示啟用；`app-query-bar` 帶「顯示停用」勾選框（`showInactiveToggle` ＋ `includeInactive`），勾選後顯示全部（含停用），由後端依 `includeInactive` 篩選（見 E 區第 2 項）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：CodeEditComponent

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| codeId | 類別代碼 | 文字 | maxLength 16 | Y | - |
| name | 類別名稱 | 文字 | maxLength 24 | Y | - |

主表表單無 `status` 欄位，狀態只能用工具列按鈕切換。

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

**明細子表（`code_item`）**

- Tab 名稱：代碼明細
- 綁定 FormArray：`items`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| codeItemId | 代碼 | 無 |
| name | 名稱 | 無 |
| seq | 排序 | 無 |
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| codeItemId | 代碼 | 文字 | maxLength 16 | Y | 同一類別內不可重複：彈窗內與其他明細重複時欄位下方紅字「同一類別內代碼重複」並停用儲存（編輯時自己原本的代碼不算）；後端另檢查，重複回 400 |
| name | 名稱 | 文字 | maxLength 24 | Y | - |
| seq | 排序 | 整數/數字 | - | N | 預設 0，填寫規則見 C-4 |
| status | 狀態 | 單選按鈕 | ACTIVE=啟用, INACTIVE=停用 | Y | 新增預設 ACTIVE |

### D-3. 下拉選單彈窗

沿用 CodeDialogComponent，見其 JSDoc `@example`。資料來源 GraphQL `codeItems` 由後端過濾，前端不過濾狀態。

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `code`。本模組特有的部分：

1. **`GET /code/create` 的預設值**：`status='ACTIVE'`、`ver=null`。
2. **類別列表改用 GraphQL `codes`**（無 `GET /code/list`）：`keyword` 比對類別代碼、名稱；未給 `sort` 時依類別代碼排序。可篩選、排序的欄位見後端 `CodeBase` 的標註，共用規則見後端 repo `docs/contracts/api-conventions.md` §5。
3. **`POST /code/save`**：`items` 內同一類別下 `codeItemId` 重複時回 400；違反 [code.dbml](./code.dbml) 結構約束一律回 400。
4. **`POST /code/status`**：body `{ pk, status, ver }`，`status` 為 `ACTIVE` 或 `INACTIVE`；只改 `status`，不處理 `items`；`ver` 與資料庫不符回 409；成功回更新後的完整 `CodeEntity`。
5. **代碼明細改用 GraphQL `codeItems(codeId)`**（無 `GET /code/item/{codeId}`）：只列 `status='ACTIVE'` 的明細；類別本身 `status` 非 `ACTIVE` 或查無類別時回空列表；`keyword` 比對代碼、名稱；未給 `sort` 時依 C-4 的 seq、再依名稱排序。

## F. 待確認事項總表

無。
