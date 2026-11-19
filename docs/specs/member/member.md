# member 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

會員是店家服務對象的基本資料，供預約、寵物、服務訂單等模組透過開窗選取（`member-dialog`）取得會員身分。會員底下可登記多筆緊急聯絡人（`member_emr`），子表隨主表一起存檔。會員以停用取代刪除；停用後底下寵物、預約紀錄不受限制，仍可繼續新增預約。

## B. 資料結構

見 [member.dbml](./member.dbml)。

## C. 業務規則與邊界情況

1. **停用取代刪除**：`member` 主表不由 UI 觸發實體刪除，改用「停用／啟用」按鈕切換 `status`。
2. **停用會員名下的寵物不受限制**：停用會員不影響其寵物的預約流程，可繼續新增預約，不需要額外檢查會員狀態。
3. **不做重複性提示**：`memberId` 由 `IdNumSvc` 自動編號保證唯一；`identityNo`（身分證字號）與 `mobilePhone`（手機）都不做唯一性檢查、也不提示疑似重複，允許同一人建立多筆或家庭共用門號。
4. **緊急聯絡人（`member_emr`）隨主表一起存檔**：新增／修改／移除都是整包送出，移除即刪除該列，不提供單筆即時 API。
5. **「毛孩」「消費紀錄」頁籤唯讀**：兩個頁籤只供查看，不提供新增、修改、刪除；毛孩到毛孩資料頁修改，訂單到訂單編輯頁修改。資料採後端分頁，切換到該頁籤時才查詢，換頁、排序時重新查詢；新增模式（尚無 `pk`）不查詢，頁籤顯示空列表。
6. **雙擊開啟對應編輯頁**：雙擊「毛孩」頁籤的列開啟該毛孩的編輯頁，雙擊「消費紀錄」頁籤的列開啟該訂單的編輯頁，皆為檢視模式（`b`）。目標分頁已開啟時切換過去，不重複開啟（`TabService.addTab()` 以 `path` 判斷是否已開）。
7. **消費紀錄不列取消的訂單**：只列 `OPEN`（服務中、待取件）與 `COMPLETED`（已結帳），`CANCELLED` 由查詢條件排除。
8. **毛孩頁籤列出停用毛孩**：啟用與停用皆列出，以「狀態」欄區分，不提供「顯示停用」勾選。

## D. 前端行為需求

### 開發前置

1. **唯讀頁籤用 `app-query-grid`**：「毛孩」「消費紀錄」頁籤放在既有 `mat-tab-group`（與「緊急聯絡人」同一組），表格用 `app-query-grid`（唯讀、支援 `rowDoubleClicked`），不用 `app-edit-grid`。用法見其 JSDoc `@example`。
2. **跨模組開啟編輯分頁**：`EditSuper`／`QuerySuper` 現有的開分頁方法只開本模組（路徑取 `basePath()`、標題取目前分頁名稱）。需新增可指定模組的共用方法（建議放 `TabService`），參數為路徑（如 `/pet/{pk}`）、分頁標題、`queryParams`，內部呼叫 `addTab()` 後 `router.navigate()`。分頁標題沿用既有格式「{選單名稱}({標題欄位})」：毛孩為「毛孩資料({name})」，訂單為「訂單查詢({svcorderId})」。`pet.md` 的「美容紀錄」頁籤共用此方法。

### D-1. 查詢頁面：MemberQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| memberId | 會員編號 | 主要排序(asc) |
| name | 會員名稱 | 無 |
| mobilePhone | 手機 | 無 |

預設只顯示啟用；`app-query-bar` 帶「顯示停用」勾選框（`showInactiveToggle` ＋ `includeInactive`），勾選後顯示全部（含停用），由後端依 `includeInactive` 篩選（見 E 區第 2 項）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 的關鍵字重新查詢；關鍵字框按 Enter 或點放大鏡鈕觸發，`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：MemberEditComponent

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| memberId | 會員編號 | 文字 | - | N | 系統自動編號（`IdNumSvc`），`readonly`，無法手動修改 |
| name | 會員姓名 | 文字 | maxLength 20 | Y | - |
| mobilePhone | 行動電話 | 電話 | maxLength 10 | Y | - |
| phone | 市話 | 電話 | maxLength 10 | N | - |
| identityNo | 身分證字號 | 文字 | maxLength 10 | N | 填寫時須恰為 10 碼，否則存檔時跳出「身分證字數不正確」；未填不擋存檔 |
| birthday | 生日 | 日期 | - | N | - |
| address | 地址 | 文字 | maxLength 300 | N | - |
| rmk | 備註 | 多行文字/備註 | rows 5、maxLength 200 | N | - |

主表表單無 `status` 欄位，狀態只能用工具列按鈕切換。

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

**明細子表（`member_emr`，緊急聯絡人）**

- Tab 名稱：緊急聯絡人
- 綁定 FormArray：`emrs`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| name | 聯絡人姓名 | 無 |
| mobilePhone | 聯絡人手機 | 無 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| name | 聯絡人姓名 | 文字 | maxLength 20 | Y | - |
| mobilePhone | 聯絡人手機 | 電話 | maxLength 10 | Y | - |

**唯讀頁籤一：毛孩**（規則見 C-5、C-6、C-8）

- Tab 名稱：毛孩，排在「緊急聯絡人」之前
- 資料來源：GraphQL `pets(includeInactive: true, filters: [{ field: "memberUid", op: EQ, value: 本會員 pk }])`
- 不綁定 FormArray，不隨主表存檔

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| petId | 毛孩編號 | 預設排序(asc) |
| name | 毛孩名稱 | 無 |
| species.name | 物種 | 無 |
| variety.name | 品種 | 無 |
| sex | 性別 | 格式化：M→男生、F→女生 |

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 雙擊列 | 開啟毛孩編輯頁 | 見開發前置第 2 項，路徑 `/pet/{pk}` |

**唯讀頁籤二：消費紀錄**（規則見 C-5、C-6、C-7）

- Tab 名稱：消費紀錄，排在「毛孩」之後、「緊急聯絡人」之前
- 資料來源：GraphQL `svcorders(filters: [{ field: "memberUid", op: EQ, value: 本會員 pk }, { field: "status", op: NE, value: "CANCELLED" }])`
- 不綁定 FormArray，不隨主表存檔

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：依 `svcorder.md` C-2 顯示服務中、待取件、已結帳 |
| orderDate | 服務日期 | 預設排序(desc)；格式化：`yyyy/MM/dd` |
| svcorderId | 訂單編號 | 無 |
| pet.name | 毛孩 | 無 |
| totalAmount | 應收總額 | 金額格式 |

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 雙擊列 | 開啟訂單編輯頁 | 見開發前置第 2 項，路徑 `/svcorder/{pk}` |

### D-3. 下拉選單彈窗

沿用 `MemberDialogComponent`，見其 JSDoc `@example`。

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `member`，端點形狀與其他模組相同。本模組特有的部分：

1. **`GET /member/create` 的預設值**：`status='ACTIVE'`、`ver=null`。
2. **列表改用 GraphQL `members`**（無 `GET /member/list`）：查詢頁與 `member-dialog` 共用；`keyword` 比對會員編號、姓名、手機、市話；`member-dialog` 固定 `includeInactive: false`；未給 `sort` 時依會員編號排序。可篩選、排序的欄位見後端 `MemberBase` 的 `@Filterable`／`@Sortable`，共用規則見後端 repo `docs/contracts/api-conventions.md` §5。
3. **`POST /member/status`**：body `{ pk, status, ver }`，`status` 為 `ACTIVE` 或 `INACTIVE`；只改 `status`，不處理 `emrs`；`ver` 與資料庫不符回 409；成功回更新後的完整 `MemberEntity`。

4. **唯讀頁籤的資料來源**用 GraphQL 列表查詢，本模組不新增端點：「毛孩」用 `pets`，「消費紀錄」用 `svcorders`（查詢條件見 D-2 唯讀頁籤；規則見後端 repo `docs/contracts/api-conventions.md` §5）。

`/save` 違反 [member.dbml](./member.dbml) 所列的結構規則、唯一約束與欄位約束時，後端一律回 400。

## F. 待確認事項總表

1. 一隻毛孩可否有多位飼主 — 使用者回覆：不可，`pet.memberuid` 只存一位會員。
2. 會員頁是否顯示毛孩清單 — 使用者回覆：顯示，唯讀，雙擊開啟毛孩編輯頁。
3. 毛孩頁籤是否列停用毛孩 — 使用者回覆：都列出，以狀態欄區分。
4. 消費紀錄頁籤 — 使用者回覆：本次就做，唯讀，雙擊開啟訂單編輯頁。
5. 消費紀錄是否列取消的訂單 — 使用者回覆：不列。
6. 消費紀錄排序 — 使用者回覆：依服務日期由新到舊。
