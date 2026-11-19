# homevisit 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供店家管理者維護到府費率——依距離區間對應單趟費用，供到府預約開單時帶入外出費。價目表為單趟收費（每公里 40 元、最遠 10 公里，超過另洽），實收來回。使用者為店家管理者，設定後極少變動。

## B. 資料結構

完整欄位表見 [homevisit.dbml](./homevisit.dbml)。

## C. 業務規則與邊界情況

1. **以停用取代刪除**：UI 不觸發實體刪除，改用「停用／啟用」按鈕切換 `status`。
2. **距離由人工輸入**：預約的 `km` 由開單者填寫，不串接地圖 API。
3. **查費率**（消費端行為）：以預約的 `km` 找啟用列中 `kmMin`～`kmMax`（含端點）涵蓋者。`km` 為空或查無列（超出 10 公里）時，**費用留空，不阻擋開單**，由開單者人工報價。
4. **來回計費**：本表存單趟費用；訂單明細 `HOMEVISIT` 的 `price` 帶 `fee`、`qty` 固定 2，小計即來回費用。
5. **已引用的列可修改**：訂單明細已快照名稱與價格，修改區間或費用不影響既有訂單。
6. **價目表轉費率列的判讀**（種子資料依此建立）：「1公里(含未滿)」對應 0～1.0；「N公里」對應 (N−1).1～N.0，相鄰區間以 0.1 銜接；「10公里以上另洽」不建列，依 C-3 留空。
7. **營運限制不驗證**：僅限小型犬貓、須先到店評估，系統不檢查。

## D. 前端行為需求

### D-1. 查詢頁面：HomevisitQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| kmMin | 距離下限(km) | 主要排序(asc) |
| kmMax | 距離上限(km) | 無 |
| fee | 單趟費用 | 金額格式 |

全部列都顯示（含停用）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 重新查詢；`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：HomevisitEditComponent

**表單欄位表**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| kmMin | 距離下限(km) | 整數/數字 | 小數1位，範圍 0～9999.9 | Y | 含端點；不得大於上限 |
| kmMax | 距離上限(km) | 整數/數字 | 小數1位，範圍 0～9999.9 | Y | 含端點；與其他啟用列區間重疊時後端回 400 |
| fee | 單趟費用 | 金額 | 小數2位 | Y | 須大於 0 |

表單無 `status` 欄位，狀態只能用工具列按鈕切換。本模組無明細子表。

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `homevisit`。本模組特有的部分：

1. **`GET /homevisit/create` 的預設值**：`status='ACTIVE'`、`ver=null`，其餘欄位空值。
2. **列表改用 GraphQL `homevisits`**（無 `GET /homevisit/list`）：查詢頁帶 `includeInactive: true` 列出全部（含停用），不支援 `keyword`；未給 `sort` 時依距離下限排序。可篩選、排序的欄位見後端 `HomevisitBase` 的 `@Filterable`／`@Sortable`，共用規則見後端 repo `docs/contracts/api-conventions.md` §5。到府費率由後端於 `POST /svcorder/fromappointment` 開單時查詢，前端不自行查價。
3. **`POST /homevisit/save`**：違反 [homevisit.dbml](./homevisit.dbml) Table Note 所列檢查一律回 400。response 的標題欄位為 `kmMax`，查詢頁與編輯頁元件皆覆寫 `titleField = 'kmMax'`。
4. **`POST /homevisit/status`（新增）**：body `{ pk, status, ver }`，`status` 為 `ACTIVE` 或 `INACTIVE`；改為 `ACTIVE` 時與其他啟用列重疊回 400；`ver` 與資料庫不符回 409；成功回更新後的完整 `HomevisitEntity`。

## F. 待確認事項總表

- 距離區間結構 — 使用者回覆：比照 `basicsvc_price` 保留上下限，含端點、啟用列不可重疊、允許空隙，相鄰區間以 0.1 銜接。
- `status` — 使用者回覆：改為 ACTIVE／INACTIVE，停用取代刪除（被 `svcorder_item` 引用）。
- `/save` 標題欄位 — 使用者回覆：`kmMax`。
- `fee` 是否允許 0 — 使用者回覆：不允許，須大於 0。
