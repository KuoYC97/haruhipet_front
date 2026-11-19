# basicsvc 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供店家管理者維護「基本服務」項目及其定價——洗澡、大修（剪毛）、純剃毛等每次美容必選其一的主服務。每個服務項目屬於一個種類（狗、貓各自建項目），定價依「體重區間 × 毛質類型」分級，價目表上全部標示「起」，為建議底價，成交價記在服務訂單。預約、服務訂單透過本模組取得服務項目與建議價。使用者為店家管理者，設定後極少變動。

## B. 資料結構

完整欄位表見 [basicsvc.dbml](./basicsvc.dbml)。

## C. 業務規則與邊界情況

1. **以停用取代刪除**：`basicsvc` 主表不由 UI 觸發實體刪除，改用「停用／啟用」按鈕切換 `status`。
2. **種類資料取得**：編輯頁載入時呼叫一次 GraphQL `speciesOptions`，前端自行過濾 `status='ACTIVE'`，種類下拉與定價列的毛質下拉都用這份資料。
3. **種類建立後不可修改**：新增模式選定種類後，儲存即固定；選錯時停用該項目並重建。新增模式下變更種類，須清空已填的定價列（毛質屬於原種類，已失效）。
4. **定價列毛質選項**：只列所選種類底下的啟用毛質，另加該列目前已選的那一項（即使已停用），未修改時存檔照常通過；要改選時只能選啟用項目。後端存檔只檢查種類一致，不檢查是否啟用。
5. **種類停用不連動**：服務項目是否可選只看自己的 `status`。
6. **開窗選取**（預約、訂單選基本服務）：只列 `status='ACTIVE'` 且 `speciesuid` 等於毛孩種類的項目，以 `basicsvcid` 排序；查詢頁顯示全部（含停用）。
7. **查建議價**（消費端行為）：以毛孩的毛質與體重，找該項目底下「毛質相同、體重落在 `weightmin`～`weightmax`（含端點）」的定價列。毛孩的毛質或體重為空、或查不到定價列（體重超出價目表範圍、該毛質未定價）時，**建議價留空，不阻擋開單**，由開單者人工填成交價。
8. **品種加費不在本模組**：洗&剪的固定加費犬貓種見 `species_variety.fee`，一張訂單只收一次。
9. **「純剃毛」的價格等同洗澡**：需自行建立與洗澡相同的定價列，系統不做連動。
10. **定價列無「停用」**：不需要的列直接刪除（訂單明細已快照名稱與價格，不參照定價列）。
11. **價目表轉定價列的判讀**（種子資料依此建立，店家日後新增照同一規則）：
    - 價目表「3下」「2下」等「N 公斤以下」的級距，對應體重 0～N（含）；相鄰區間以 0.1 銜接（3.0 → 3.1）。
    - 貓「幼貓2下」只有單層短毛洗澡有價：單層短毛拆成 0～2.0、2.1～3.0 兩級，其餘毛質的「3下」從 0 起；單層短毛剪毛從 2.1 起。
    - 價目表「剪」與美容單「大修」為同一服務，品名採「剪毛」。
    - 超出價目表最大體重（狗 52、貓 13）不建列，依 C-7 留空。

## D. 前端行為需求

### D-1. 查詢頁面：BasicsvcQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| basicsvcId | 服務編號 | 主要排序(asc) |
| name | 服務名稱 | 無 |
| species.name | 適用種類 | 無 |

全部項目都顯示（含停用）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 重新查詢；`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：BasicsvcEditComponent

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| basicsvcId | 服務編號 | 文字 | - | N | `readonly`；由後端 `IdNumSvc` 自動編號（B+5碼），新增時為空、儲存後才有值 |
| name | 服務名稱 | 文字 | maxLength=100 | Y | 同種類下不可重複，重複時後端回 400 |
| speciesUid | 適用種類 | 下拉選單 | 資料來源：種類（C-2），`value` 取 `pk`、`label` 取 `name` | Y | 僅新增模式可編輯，儲存後唯讀（C-3） |

主表表單無 `status` 欄位，狀態只能用工具列按鈕切換。

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

**明細子表：定價（`basicsvc_price`）**

- Tab 名稱：定價
- 綁定 FormArray：`prices`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API
- 新增模式尚未選種類時，按「新增」提示「請先選擇適用種類」，不開 Dialog

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| coattypeUid | 毛質類型 | 格式化：依所選種類的毛質顯示名稱；預設排序依毛質名稱(asc) |
| weightMin | 體重下限(kg) | 次要排序(asc) |
| weightMax | 體重上限(kg) | 無 |
| price | 建議底價 | 金額格式 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| coattypeUid | 毛質類型 | 下拉選單 | 資料來源：所選種類的毛質（C-4），`value` 取 `pk`、`label` 取 `name` | Y | - |
| weightMin | 體重下限(kg) | 整數/數字 | 小數1位，範圍 0～9999.9 | Y | 含端點；不得大於上限 |
| weightMax | 體重上限(kg) | 整數/數字 | 小數1位，範圍 0～9999.9 | Y | 含端點；同項目同毛質的體重區間不可重疊，違反時後端回 400 |
| price | 建議底價 | 金額 | 小數2位 | Y | 須大於 0 |

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `basicsvc`。本模組特有的部分：

1. **`GET /basicsvc/create` 的預設值**：`status='ACTIVE'`、`ver=null`，其餘欄位空值，`prices` 為空陣列。
2. **列表改用 GraphQL `basicsvcs`**（無 `GET /basicsvc/list`）：查詢頁帶 `includeInactive: true` 列出全部（含停用）；預約、訂單選基本服務用 `BasicsvcDialogComponent`，以 `speciesUid` 篩選且只列啟用；`keyword` 比對服務編號、名稱；未給 `sort` 時依服務編號排序。可篩選、排序的欄位見後端 `BasicsvcQry`／`BasicsvcBase` 的標註，共用規則見後端 repo `docs/contracts/api-conventions.md` §5。建議價由後端 `GET /svcorder/suggestprice` 計算，前端不自行查價。
3. **`GET /basicsvc/{pk}`** 帶出 `prices`。
4. **`POST /basicsvc/save`**：`prices` 整包送出（未出現在清單的既有列視為刪除）；違反 [basicsvc.dbml](./basicsvc.dbml) Table Note 所列檢查一律回 400，訊息指出是哪一筆。response 的標題欄位為 `name`。
5. **`POST /basicsvc/status`（新增）**：body `{ pk, status, ver }`，`status` 為 `ACTIVE` 或 `INACTIVE`；只改 `status`，不處理 `prices`；`ver` 與資料庫不符回 409；成功回更新後的完整 `BasicsvcEntity`。

## F. 待確認事項總表

- 服務編號 `basicsvcid` 的產生方式 — 使用者回覆：自動編號，格式 B+5碼（B00001），比照 `member`／`pet` 走 `IdNumSvc`，`idnum` 種子資料新增 `type='B'`；欄位原名 `itemid` 改為 `basicsvcid` 以對應表名。
- 建立後可否修改適用種類 — 使用者回覆：不可修改。
- 是否加 `status` — 使用者回覆：加，停用取代刪除（被訂單、預約明細引用）。
- 品種差價（洗&剪固定加費犬貓種）— 使用者回覆：由 `species_variety.fee` 負責，本模組不處理。
