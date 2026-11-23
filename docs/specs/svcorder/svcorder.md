# svcorder 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供服務訂單（美容單）的開立、查詢、編輯與結帳功能，記錄每次服務實際做了什麼、收了多少錢。訂單在客人到店時開立：有預約者從預約開單並帶入預約內容，現場客直接開單。訂單從服務中、通知取件到結帳為止，結帳後鎖定金額。另記錄造型規格，供下次美容參考。使用者為店家內部操作人員。

## B. 資料結構

完整欄位表見 [svcorder.dbml](./svcorder.dbml)。

## C. 業務規則與邊界情況

1. **開單來源**：有預約者在預約編輯頁按「開單」（見 `appointment.md` C-3）；現場客在本模組查詢頁按「新增」，選毛孩（或快速建檔，見 `appointment.md` C-4）後存檔即開單。兩者帶入內容見 [svcorder.dbml](./svcorder.dbml) Table Note「開單」。
2. **狀態與可用操作**：

   | 狀態 | 顯示 | 可用操作 | 可否修改 |
   |---|---|---|---|
   | `OPEN` 且 `notifyTime` 為空 | 服務中 | 通知取件、結帳、取消訂單 | 全部欄位 |
   | `OPEN` 且 `notifyTime` 有值 | 待取件 | 結帳、取消訂單 | 全部欄位 |
   | `COMPLETED` | 已結帳 | 無 | 只可改備註與造型規格 |
   | `CANCELLED` | 取消 | 無 | 只可改備註與造型規格 |

   不提供取消結帳；結帳後發現金額有誤，於備註說明。開錯單直接修改明細，不取消重開。訂單取消不影響預約狀態。
3. **毛孩可否變更**：僅現場開的單（無來源預約）在服務中、待取件時可換；從預約開的單不可換。換毛孩時飼主隨之更新、新客標記與造型規格依新毛孩重新帶出；物種不同時清空基本服務、加價服務與品種加費明細。
4. **建議價**：新增明細時依項目類型查建議價帶入成交價，可改：基本服務見 `basicsvc.md` C-7、加價服務見 `extrasvc.md` C-8、到府費見 `homevisit.md` C-3。查無建議價時留空，不阻擋存檔。
5. **成交價可留空至結帳**：服務中、待取件期間明細價格可為空；結帳時全部明細須有價格，後端回 400 並指出是哪一筆。
6. **品種加費自動加入**：明細首次出現基本服務、且毛孩品種有設定加費時，自動加一筆品種加費（價格帶品種加費金額、數量 1），可改價或刪除。已有一筆時不再加；刪除全部基本服務時不連動移除。
7. **臨時費用**：不在定價表的費用（環境清潔費、情緒保定費、品種皮毛調理差價等）以「臨時費用」新增，名稱與價格人工填寫。
8. **金額**：畫面即時顯示各列小計（價格 × 數量，價格空白以 0 計）、明細合計、折扣、應收總額；存檔後以後端重算的 `totalAmount` 為準。折扣原因寫在備註。
9. **新客標記**：開單時由後端帶出預設值（該會員無已結帳訂單為「是」），店員可改。
10. **造型規格**：開單時帶入該毛孩最近一筆已結帳訂單的造型，可改；無歷史訂單時留空。結帳、取消後仍可修改。
11. **通知取件**：按「通知取件」記錄當下時間至 `notifyTime`，訂單顯示為「待取件」。只記第一次通知，已通知後不可再按；之後的聯絡寫在備註。
12. **健康檢查以備註記錄**：紙本美容單的皮膚、耳朵、眼睛、指甲、攜帶物品檢查不設欄位，與「注意事項」「美容狀況」一併寫在備註。

## D. 前端行為需求

### 開發前置

1. 與 `appointment` 共用：`app-query-date` 日期篩選（投影到 `app-query-bar` 右側插槽）、PetDialog、BasicsvcDialog、ExtrasvcDialog、PetQuickDialog（`appointment` 先開發者負責建立）；工具列按鈕沿用 `app-edit-bar` 的內容投影，見其 JSDoc `@example`。
2. **複選框元件**：沿用 `app-input-checkbox`（`[options]` 為 `{label, value}[]`，綁定值陣列），見其 JSDoc `@example`。
3. **單選按鈕可取消選取**：沿用 `app-input-radio` 的 `[clearable]="true"`，見其 JSDoc `@example`。

### D-1. 查詢頁面：SvcorderQueryComponent

**搜尋**：右側插槽放日期篩選（`app-query-date`）與「顯示全部」按鈕。日期預設空，列出全部訂單；選定日期則列該日全部訂單（含取消）；按「顯示全部」清空日期並不帶篩選條件查詢。

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：依 C-2 顯示服務中、待取件、已結帳、取消 |
| orderDate | 服務日期 | 無 |
| createTime | 開單時間 | 格式化：`HH:mm` |
| svcorderId | 訂單編號 | 無 |
| appointment.appointmentId | 來源預約 | 無來源預約時顯示「現場」 |
| pet.name | 毛孩 | 無 |
| member.name | 飼主 | 無 |
| isNew | 新客 | 格式化：Y→新客、N→空白 |
| totalAmount | 應收總額 | 金額格式 |
| payMethod | 付款方式 | 格式化：CASH→現金、TRANSFER→轉帳、LINEPAY→LINE Pay |

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式（現場開單） |
| 查詢 | fetchGridData() | 依所選日期重新查詢 |
| 顯示全部 | onAll() | 清空日期並列出全部日期的訂單 |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：SvcorderEditComponent

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="false"`；檢視模式（`b`）依 C-2 顯示自訂按鈕，編輯／新增模式不顯示：

| 狀態 | 按鈕 | 行為 |
|---|---|---|
| 服務中 | 通知取件 | 確認後記錄通知時間 |
| 服務中、待取件 | 結帳 | 開啟結帳視窗 |
| 服務中、待取件 | 取消訂單 | 確認後改為 CANCELLED |

狀態為已結帳、取消時，編輯模式只有 `rmk` 與造型規格可改。

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| svcorderId | 訂單編號 | 文字 | - | N | `readonly`；由後端 `IdNumSvc` 自動編號（S+5碼），新增時為空、儲存後才有值 |
| status | 狀態 | 文字 | 格式化同 D-1 | N | `readonly`；只能用工具列按鈕變更 |
| appointmentId | 來源預約 | 文字 | - | N | `readonly`；無來源預約時顯示「現場」 |
| pet | 毛孩 | 開窗選取 | dlgComponent=PetDialog | Y | 旁有「快速建檔」按鈕；有來源預約時唯讀；變更依 C-3 |
| memberName | 飼主 | 文字 | - | N | `readonly`；顯示 `member.name` |
| orderDate | 服務日期 | 日期 | - | N | `readonly` |
| isNew | 新客 | 單選按鈕 | Y=是, N=否 | Y | 預設值見 C-9 |
| notifyTime | 通知取件時間 | 文字 | 格式 `yyyy-MM-dd HH:mm` | N | `readonly`；由「通知取件」按鈕寫入 |
| itemTotal | 明細合計 | 金額 | - | N | `readonly`；前端即時計算，不送後端（C-8） |
| discount | 折扣 | 金額 | 小數2位，>= 0 且不得大於明細合計 | N | 預設 0 |
| totalAmount | 應收總額 | 金額 | - | N | `readonly`；前端即時顯示，存檔後以後端值為準（C-8） |
| payMethod | 付款方式 | 文字 | 格式化同 D-1 | N | `readonly`；由結帳視窗寫入 |
| rmk | 備註 | 多行文字/備註 | maxLength=200, rows=5 | N | - |

**明細子表一：服務明細（`svcorder_item`）**

- Tab 名稱：服務明細
- 綁定 FormArray：`items`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API
- 尚未選毛孩時，按「新增」提示「請先選擇毛孩」，不開 Dialog
- 新增基本服務時依 C-6 判斷是否加入品種加費

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| itemType | 類型 | 格式化：BASIC→基本服務、EXTRA→加價服務、VARIETYFEE→品種加費、HOMEVISIT→到府費、ADHOC→臨時費用；預設排序依此順序 |
| svcName | 名稱 | 無 |
| price | 單價 | 金額格式；空白顯示「未定價」 |
| qty | 數量 | 無 |
| subtotal | 小計 | 金額格式；`price × qty`，前端計算，價格空白顯示空白 |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| itemType | 類型 | 單選按鈕 | BASIC=基本服務, EXTRA=加價服務, ADHOC=臨時費用 | Y | 僅新增時可選；編輯既有列時唯讀，品種加費、到府費只能由系統加入；切換時清空已選服務、名稱、單價 |
| basicsvc | 基本服務 | 開窗選取 | dlgComponent=BasicsvcDialog, speciesUid=毛孩的物種 | 條件 | 僅 `itemType=BASIC` 時顯示，此時必填；選定後帶入名稱與建議價（C-4） |
| extrasvc | 加價服務 | 開窗選取 | dlgComponent=ExtrasvcDialog, speciesUid=毛孩的物種 | 條件 | 僅 `itemType=EXTRA` 時顯示，此時必填；選定後帶入名稱與建議價，有計價單位時於數量旁顯示單位（如「每 10 分鐘」）；單位讀明細快照 `unit`、`unitQty`，不再查價目表 |
| svcName | 名稱 | 文字 | maxLength=100 | 條件 | `itemType=ADHOC` 時可編輯且必填；其餘類型唯讀，顯示快照名稱 |
| price | 單價 | 金額 | 小數2位，>= 0 | N | 可留空至結帳（C-5） |
| qty | 數量 | 整數/數字 | 小數1位，> 0 | Y | 預設 1；`itemType=HOMEVISIT` 時唯讀，固定 2 |

**明細子表二：造型（`svcorder_style`）**

- Tab 名稱：造型
- 不使用 `app-edit-grid`；選項直接攤開，選取結果轉為 `styles` 陣列（每個選項一列）整包送出
- 部位與選項來源：GraphQL `styleOptions`，依毛孩種類與 `style.md` C-7 過濾、排序；未選毛孩時顯示「請先選擇毛孩」
- 每個部位一列，標題為部位名稱；`isMulti='N'` 用單選按鈕（可取消選取），`isMulti='Y'` 用複選框；均非必填

**結帳視窗：SvcorderCheckoutDialog**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| totalAmount | 應收總額 | 金額 | - | N | `readonly`；顯示目前訂單的應收總額 |
| payMethod | 付款方式 | 單選按鈕 | CASH=現金, TRANSFER=轉帳, LINEPAY=LINE Pay | Y | - |

按「確認結帳」呼叫結帳 API；有明細未定價時後端回 400，顯示訊息並保持視窗開啟。

### D-3. 下拉選單彈窗

- 沿用 PetDialog，見其 JSDoc `@example`
- 沿用 BasicsvcDialog，見其 JSDoc `@example`
- 沿用 ExtrasvcDialog，見其 JSDoc `@example`

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `svcorder`。本模組特有的部分：

| 動作 | Method | 路徑 | Request | Response |
|---|---|---|---|---|
| 取得列表 | POST | /graphql（`svcorders`） | `filters`、`sort`、`page`、`size`；可篩選、排序的欄位見後端 `SvcorderBase`／`SvcorderQry` 的標註（另可依開單時間 `createTime` 排序）。本模組查詢頁指定日期時以 `orderDate` EQ 篩選該日全部訂單（含取消），按「顯示全部」時不帶 `filters`；兩者皆不帶 `sort`，由後端預設排序；`pet` 編輯頁「美容紀錄」以 `petUid`、`member` 編輯頁「消費紀錄」以 `memberUid` 篩選，兩者皆以 `status` NE `CANCELLED` 排除取消 | `{ items, total }`，每筆帶 `appointment`（`appointmentId`）、`pet`、`member` 的名稱；未給 `sort` 時依服務日期由新到舊，同日依開單先後由新到舊。共用規則見後端 repo `docs/contracts/api-conventions.md` §5 |
| 取得新增初始值 | GET | /svcorder/create | `petUid`（選填） | SvcorderEntity（預設：status='OPEN'、orderDate=今天、discount=0、totalAmount=0、items=[]、styles=[]、ver=null）。帶 `petUid` 時另依 [svcorder.dbml](./svcorder.dbml) Table Note「開單」第 3 項帶出 `pet`、`member`、`isNew`、`styles`；前端在新增模式選定毛孩、或依 C-3 換毛孩時呼叫，以回傳值覆蓋這四項 |
| 載入單筆 | GET | /svcorder/{pk} | - | SvcorderEntity，帶 `appointment`、`pet`（含 `species`、`variety`）、`member`、`items`、`styles` |
| 儲存（新增+修改） | POST | /svcorder/save | SvcorderEntity，`items`、`styles` 整包送出（未出現的既有列視為刪除） | SvcorderEntity；標題欄位為 `svcorderId`，查詢頁與編輯頁元件覆寫 `titleField`。不接受以本端點變更 `status`、`notifyTime`、`payMethod`；`totalAmount` 由後端重算。違反 Table Note 所列檢查回 400 |
| 從預約開單 | POST | /svcorder/fromappointment | `{ pk, ver }`（預約的 pk 與 ver） | 建立後的完整 SvcorderEntity；依 Table Note「開單」第 1、3、4 項建立，同一交易內將預約改為 ARRIVED。預約不為 BOOKED 回 400；`ver` 與資料庫不符回 409 |
| 通知取件 | POST | /svcorder/notify | `{ pk, ver }` | 更新後的完整 SvcorderEntity；`notifyTime` 設為當下時間。狀態不為 OPEN 或已有 `notifyTime` 回 400；`ver` 不符回 409 |
| 結帳 | POST | /svcorder/checkout | `{ pk, payMethod, ver }` | 更新後的完整 SvcorderEntity；寫入 `payMethod`、status 改為 COMPLETED。依 Table Note 存檔檢查第 3 項驗證，違反回 400；`ver` 不符回 409 |
| 取消 | POST | /svcorder/status | `{ pk, status, ver }` | 更新後的完整 SvcorderEntity；只允許 OPEN→CANCELLED，其餘回 400；`ver` 不符回 409 |
| 查建議價 | GET | /svcorder/suggestprice | `petUid`、`itemType`（BASIC／EXTRA）、`svcUid`（基本或加價服務的 pk） | `{ price, unit, unitQty }`，基本服務與查無時皆為 null；加價服務帶命中級距的 `unit`、`unitQty`。規則見 `basicsvc.md` C-7、`extrasvc.md` C-8 |

**建議價只由後端計算**：手動新增明細（C-4）呼叫 `/svcorder/suggestprice`；`/svcorder/fromappointment` 內部沿用同一個計價 Service（後端 `docs/backend-todo.md`「計價邏輯」列）。前端不自行查價。`unit`、`unitQty` 由後端於寫入 EXTRA 明細時快照，不信任前端送來的值。

## F. 待確認事項總表

1. 訂單何時開立 — 使用者回覆：客人到店時開單，有預約者從預約開單，現場客直接開單。
2. 訂單狀態 — 使用者回覆：OPEN／COMPLETED／CANCELLED；「待取件」由 `notifyTime` 推導，不另設狀態；不做 REFUNDED。
3. 從預約開單帶入內容 — 使用者回覆：毛孩、服務明細（附建議價）、到府費（來回）全部帶入，可改；查無到府費率時仍加一筆、價格留空。
4. 一張預約可開幾張訂單 — 使用者回覆：最多一張（含已取消）；開錯直接修改，不取消重開。
5. 明細價格可否為空 — 使用者回覆：OPEN 期間可，結帳時必填；不可為負數。
6. 品種加費 — 使用者回覆：首次出現基本服務時自動加入，每張訂單至多一筆，可改價或刪除。
7. 新客標記 — 使用者回覆：依會員有無已結帳訂單帶預設值，可改，存於訂單。
8. 付款方式 — 使用者回覆：CASH／TRANSFER／LINEPAY；儲值金、票券待相關模組建立後再加。
9. 結帳後可否修改 — 使用者回覆：結帳、取消後鎖定，只可改備註與造型規格；不提供取消結帳。
10. 造型規格 — 使用者回覆：開單帶入該毛孩上次已結帳訂單的造型；選項直接攤開，各部位單選或複選依 `style` 設定。
11. 健康檢查 — 使用者回覆：不設欄位，與注意事項、美容狀況一併寫在備註。
12. 折扣 — 使用者回覆：只記金額，原因寫備註。
13. 會員欄位 — 使用者回覆：保留 `memberuid` 並改必填，開單時由毛孩帶入。
14. 訂單取消對預約的影響 — 使用者回覆：不影響，預約維持 ARRIVED。
15. 毛孩可否變更 — 使用者回覆：僅現場開的單在 OPEN 期間可換。
16. 通知取件可否重按 — 使用者回覆：不可，只記第一次。
17. 手動新增明細類型 — 使用者回覆：只限基本服務、加價服務、臨時費用。
18. 訂單編號 — 使用者回覆：S+5碼，`idnum` 種子資料新增 `type='S'`。
19. 建議價計算位置 — 使用者回覆：統一由後端計算（`/svcorder/suggestprice`）；`basicsvc.md`、`extrasvc.md`、`homevisit.md` E 區改為不由前端查價。
20. 造型選項來源 — 使用者回覆：自共用代碼獨立為 `style` 模組，部位依種類由店家維護；`svcorder_style` 只存 `styleitemuid`。
21. 依毛孩或會員查訂單 — 使用者回覆：用 GraphQL `svcorders` 以 `petUid`、`memberUid` 篩選，供毛孩「美容紀錄」與會員「消費紀錄」唯讀頁籤使用，見 E 區。
