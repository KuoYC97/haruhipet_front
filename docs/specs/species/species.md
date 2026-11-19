# species 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供店家管理者維護「種類」及其專屬選項——體型、品種、毛質。同一個種類的這三類選項集中在一頁維護：狗有體型分級（依體重判定）、貓沒有；品種可設定固定加價金額與建議毛質；毛質選項依種類各自定義（狗與貓不同）。毛孩建檔、基本服務與加價服務定價、服務訂單透過本模組取得這些選項。使用者為店家管理者，設定後極少變動。

## B. 資料結構

完整欄位表見 [species.dbml](./species.dbml)。

## C. 業務規則與邊界情況

1. **種類以停用取代刪除**：`species` 主表不由 UI 觸發實體刪除，改用「停用／啟用」按鈕切換 `status`。
2. **種類可新增**：`speciesid` 可修改，不可與其他種類重複，違反回 400。
3. **種類停用時，底下體型、品種、毛質一律不可選**，不論各列自己的 `status`。
4. **子表以停用取代刪除**：未被引用的列可在 Grid 刪除，存檔時實體刪除；已被引用的列存檔時後端回 400，訊息指出是哪一筆，改以停用處理。前端不提供「是否被引用」的旗標。
5. **體型判定**（前端計算）：只使用啟用的 `species_size` 列，取 `weight >= weightmin` 中 `weightmin` 最大者；體重低於最小下限歸最小一級。種類底下沒有啟用的體型時不判定，`pet.sizeuid` 留空。停用某體型不改動既有毛孩的 `sizeuid`，只影響之後的建檔與體重變動後的重算。
6. **品種加費**：`fee` 為 null 代表不加費，有值必須大於 0。僅適用基本服務，一張訂單只收一次。
7. **建議毛質**：毛孩建檔選品種時帶出，可改不強制。品種上設定的毛質若已停用，不帶出。品種的建議毛質下拉只列同一種類、已存檔且啟用的毛質，新增的毛質需先存檔才能被選為建議毛質。
8. **停用毛質不影響品種上的建議毛質設定**：設定保留，重新啟用後自動恢復。
9. **跨種類一致性由消費端後端把關**：`pet`、`basicsvc`、`extrasvc` 存檔時，所選體型、品種、毛質所屬種類必須等於該筆的 `speciesuid`，違反回 400。規則寫在各模組規格書。
10. **同種類下名稱不可重複**（體型、品種、毛質各自）；同種類下體型的 `weightmin` 不可重複。含停用列。違反回 400。

## D. 前端行為需求

### D-1. 查詢頁面：SpeciesQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| speciesId | 種類代碼 | 主要排序(asc) |
| name | 種類名稱 | 無 |

預設只顯示啟用；`app-query-bar` 帶「顯示停用」勾選框（`showInactiveToggle` ＋ `includeInactive`），勾選後顯示全部（含停用），由後端依 `includeInactive` 篩選（見 E 區第 2 項）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 重新查詢；`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：SpeciesEditComponent

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| speciesId | 種類代碼 | 文字 | - | Y | - |
| name | 種類名稱 | 文字 | - | Y | - |

主表表單無 `status` 欄位，狀態只能用工具列按鈕切換。

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

**明細子表一：品種（`species_variety`）**

- Tab 名稱：品種
- 綁定 FormArray：`varieties`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| name | 品種名稱 | 預設排序(asc) |
| fee | 加價金額 | 金額格式；null 顯示空白 |
| coattypeUid | 建議毛質 | 格式化：依 `coats` 中對應列顯示毛質名稱 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| name | 品種名稱 | 文字 | - | Y | 同種類下不可重複，重複時後端回 400 |
| fee | 加價金額 | 金額 | 小數2位 | N | 建議底價；空白代表不加費，有值須大於 0 |
| coattypeUid | 建議毛質 | 下拉選單 | 資料來源：本頁「毛質」Tab 中已存檔且啟用的列，`value` 取 `pk`、`label` 取 `name` | N | 特殊邏輯：選項不寫死，隨毛質 Tab 的已存檔資料 |
| status | 狀態 | 單選按鈕 | ACTIVE=啟用, INACTIVE=停用 | Y | 新增預設 ACTIVE |

**明細子表二：體型（`species_size`）**

- Tab 名稱：體型
- 綁定 FormArray：`sizes`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| weightMin | 體重下限 | 預設排序(asc) |
| name | 體型名稱 | 無 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| name | 體型名稱 | 文字 | - | Y | 同種類下不可重複，重複時後端回 400 |
| weightMin | 體重下限 | 整數/數字 | 小數1位，範圍 0～999.9 | Y | 含端點；同種類下不可重複 |
| status | 狀態 | 單選按鈕 | ACTIVE=啟用, INACTIVE=停用 | Y | 新增預設 ACTIVE |

**明細子表三：毛質（`species_coat`）**

- Tab 名稱：毛質
- 綁定 FormArray：`coats`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API
- 刪除前檢查：列已存檔且被品種設為建議毛質時，Grid 擋下刪除並指出是哪一個品種

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| name | 毛質名稱 | 預設排序(asc) |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| name | 毛質名稱 | 文字 | - | Y | 同種類下不可重複，重複時後端回 400 |
| status | 狀態 | 單選按鈕 | ACTIVE=啟用, INACTIVE=停用 | Y | 新增預設 ACTIVE |

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `species`。本模組特有的部分：

1. **`GET /species/create` 的預設值**：`status='ACTIVE'`、`ver=null`，其餘欄位空值，`sizes`、`varieties`、`coats` 為空陣列。
2. **列表改用 GraphQL**（無 `GET /species/list`）：查詢頁用 `speciesPage`（後端分頁，`keyword` 比對種類代碼、名稱，未給 `sort` 時依種類代碼排序）；`pet`、`basicsvc`、`extrasvc`、`style` 編輯頁與快速建檔視窗取選項用 `speciesOptions`（不分頁，全部種類含停用，帶 `sizes`、`varieties`、`coats` 子表），停用的過濾由呼叫端處理。共用規則見後端 repo `docs/contracts/api-conventions.md` §5。
3. **`POST /species/save`**：`sizes`、`varieties`、`coats` 整包送出；違反 [species.dbml](./species.dbml) Table Note 所列檢查一律回 400，訊息指出是哪一筆。response 的標題欄位為 `name`。
4. **`POST /species/status`**：body `{ pk, status, ver }`；只改 `status`，不處理子表；`ver` 與資料庫不符回 409；成功回更新後的完整 `SpeciesEntity`。

`/save` 違反 [species.dbml](./species.dbml) 所列的結構規則、唯一約束與欄位約束時，後端一律回 400。

## F. 待確認事項總表

- 其他模組（`pet`、`basicsvc`、`extrasvc`）取得某種類底下啟用的體型、品種、毛質的端點形狀 — 使用者回覆：不新增端點，沿用 `GET /species/list`，前端過濾 `status='ACTIVE'`。
- `GET /species/list` 是否帶出 `sizes`、`varieties`、`coats` 子表 — 使用者回覆：帶出，由後端維持。
- `speciesid` 建立後是否不可修改 — 使用者回覆：可修改。
