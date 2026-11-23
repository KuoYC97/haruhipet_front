# appointment 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供預約的新增、查詢、編輯功能，供店家人員在客人來電或傳訊時排定到店（或到府）服務的時間與預計項目。預約只負責「到店之前」：一筆預約對一隻毛孩，客人到店時從預約開立訂單，預約即結束；之後的服務進度與金額記在訂單。新客人可在預約頁以快速建檔一併建立會員與毛孩。使用者為店家內部操作人員。

## B. 資料結構

完整欄位表見 [appointment.dbml](./appointment.dbml)。

## C. 業務規則與邊界情況

1. **與訂單的分工**：預約管到店之前，訂單管到店之後。從預約開單後預約固定為「已到店」，之後訂單內容的增減不回寫預約；預約與訂單的服務項目可以不同。
2. **狀態與可用操作**：

   | 狀態 | 可用操作 | 可否修改 |
   |---|---|---|
   | 已預約 `BOOKED` | 開單、取消預約、標記未到 | 全部欄位 |
   | 已到店 `ARRIVED` | 無 | 只可改備註 |
   | 取消 `CANCELLED`／未到 `NO_SHOW` | 恢復預約（限預約日期為今日或之後） | 只可改備註 |

   只有「已預約」可以開單；取消、未到的預約不會產生訂單。「未到」由店員手動標記，系統不自動標記。
3. **開單**：按「開單」後由後端建立訂單並將預約改為「已到店」，完成後開啟該訂單的編輯頁。帶入內容見 [svcorder.dbml](../svcorder/svcorder.dbml) Table Note「開單」。
4. **快速建檔**：選毛孩旁的「快速建檔」按鈕開啟小視窗，填飼主姓名、手機、毛孩名稱、物種，存檔時一次建立會員與毛孩，並將該毛孩帶回本預約。手機已有會員使用時不建立新會員，毛孩建在該會員名下（忽略所填姓名），並提示「已存在會員○○○，毛孩已建在其名下」。品種、體重可到店後再至毛孩頁補齊；未補齊時開單查不到建議價，由店員人工填價。
5. **服務項目依毛孩物種**：須先選毛孩才能新增服務項目，開窗只列該物種的啟用服務。變更毛孩且物種不同時，清空已選的服務項目。
6. **服務項目可為空**：客人未決定做什麼時可不選，到店開單後於訂單新增。
7. **時段重疊提醒**：存檔前前端以當天預約比對，時段（預約時間起算 `estMin` 分鐘）與其他非取消、非未到的預約重疊時，提示並列出重疊的預約，使用者確認後仍可存檔；後端不檢查。`estMin` 為空的預約不列入比對。
8. **到府地址**：服務地點切換為「到府」時，地址為空則帶入飼主地址，可修改。切回「到店」時清空地址與距離。

## D. 前端行為需求

### 開發前置

1. **時間輸入元件**：沿用 `app-input-time`（綁定字串 `HH:mm`，可輸入任意時間），見其 JSDoc `@example`。
2. **日期篩選**：沿用 `app-query-date`，由頁面投影到 `app-query-bar` 的右側插槽（`end`），見其 JSDoc `@example`；預設空（全部），變更即重新查詢。
3. **`app-edit-bar` 自訂按鈕**：沿用 `app-edit-bar` 的內容投影放入本模組的按鈕（開單、取消預約、標記未到、恢復預約），見其 JSDoc `@example`。

### D-1. 查詢頁面：AppointmentQueryComponent

**搜尋**：右側插槽由左至右放日期篩選（開發前置 2）與「顯示全部」按鈕。預設不篩選日期，列出全部預約；選定日期則列該日全部預約（含取消、未到）；點「顯示全部」清空日期並列出全部日期的預約。

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：BOOKED→已預約、ARRIVED→已到店、CANCELLED→取消、NO_SHOW→未到 |
| apptDate | 預約日期 | 無（未指定排序時，後端依預約日期由新到舊、同日依預約時間由早到晚） |
| apptTime | 預約時間 | 格式化：`HH:mm` |
| appointmentId | 預約編號 | 無 |
| pet.name | 毛孩 | 無 |
| pet.member.name | 飼主 | 無 |
| pet.species.name | 物種 | 無 |
| svcPlace | 地點 | 格式化：S→到店、H→到府 |
| estMin | 預估(分) | 無 |
| items | 服務項目 | 格式化：各列服務名稱以「、」串接 |

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依所選日期重新查詢 |
| 顯示全部 | onAll() | 清空日期並列出全部日期的預約 |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：AppointmentEditComponent

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="false"`；檢視模式（`b`）依狀態顯示自訂按鈕（開發前置 3），編輯／新增模式不顯示：

| 狀態 | 按鈕 | 行為 |
|---|---|---|
| BOOKED | 開單 | 確認後呼叫開單 API，成功後開啟新訂單的編輯頁（C-3） |
| BOOKED | 取消預約 | 確認後改為 CANCELLED |
| BOOKED | 標記未到 | 確認後改為 NO_SHOW |
| CANCELLED／NO_SHOW | 恢復預約 | 預約日期早於今天時不顯示；確認後改為 BOOKED |

狀態不為 BOOKED 時，編輯模式除 `rmk` 外全部唯讀。

**表單欄位表（主表）**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| appointmentId | 預約編號 | 文字 | - | N | `readonly`；由後端 `IdNumSvc` 自動編號（A+5碼），新增時為空、儲存後才有值 |
| status | 狀態 | 文字 | 格式化同 D-1 | N | `readonly`；只能用工具列按鈕變更 |
| pet | 毛孩 | 開窗選取 | dlgComponent=PetDialog | Y | 旁有「快速建檔」按鈕（C-4）；變更時依 C-5 處理服務項目 |
| memberName | 飼主 | 文字 | - | N | `readonly`；顯示所選毛孩的飼主姓名 |
| apptDate | 預約日期 | 日期 | - | Y | - |
| apptTime | 預約時間 | 時間 | `HH:mm` | Y | - |
| estMin | 預估服務時間(分) | 整數/數字 | 整數，範圍 1～999 | N | 存檔前依 C-7 檢查時段重疊 |
| svcPlace | 服務地點 | 單選按鈕 | S=到店, H=到府 | Y | 切換時依 C-8 |
| address | 到府地址 | 文字 | maxLength=300 | 條件 | 僅 `svcPlace=H` 時顯示，此時必填 |
| km | 到府距離(km) | 整數/數字 | 小數1位，範圍 0～9999.9 | N | 僅 `svcPlace=H` 時顯示 |
| rmk | 備註 | 多行文字/備註 | maxLength=200, rows=5 | N | - |

**明細子表：服務項目（`appointment_item`）**

- Tab 名稱：服務項目
- 綁定 FormArray：`items`
- 明細維持 `app-edit-grid` 整包儲存與列刪除，不提供單筆即時 API
- 尚未選毛孩時，按「新增」提示「請先選擇毛孩」，不開 Dialog

Grid 顯示欄位表

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| svcType | 類型 | 格式化：BASIC→基本服務、EXTRA→加價服務；預設排序(asc) |
| svcName | 服務名稱 | 顯示 `basicsvc.name` 或 `extrasvc.name` |

Dialog 編輯欄位表

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| svcType | 類型 | 單選按鈕 | BASIC=基本服務, EXTRA=加價服務 | Y | 切換時清空已選服務 |
| basicsvc | 基本服務 | 開窗選取 | dlgComponent=BasicsvcDialog, speciesUid=毛孩的物種 | 條件 | 僅 `svcType=BASIC` 時顯示，此時必填 |
| extrasvc | 加價服務 | 開窗選取 | dlgComponent=ExtrasvcDialog, speciesUid=毛孩的物種 | 條件 | 僅 `svcType=EXTRA` 時顯示，此時必填 |

**快速建檔視窗：PetQuickDialog**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| memberName | 飼主姓名 | 文字 | maxLength=20 | Y | - |
| mobilePhone | 飼主手機 | 電話 | maxLength=10 | Y | - |
| petName | 毛孩名稱 | 文字 | maxLength=48 | Y | - |
| speciesUid | 物種 | 下拉選單 | 資料來源：GraphQL `speciesOptions` 過濾 `status='ACTIVE'`，`value` 取 `pk`、`label` 取 `name` | Y | - |
| sex | 性別 | 單選按鈕 | M=男生, F=女生 | Y | 預設 M |

存檔成功回傳新建的毛孩（含飼主），關閉視窗並帶入呼叫端的毛孩欄位。

### D-3. 下拉選單彈窗

新建，供本模組與 `svcorder` 共用：

| Dialog | 用途 | Grid 顯示欄位 | 操作行為 |
|---|---|---|---|
| PetDialog | 選毛孩 | petId、name（毛孩）、member.name（飼主）、species.name（物種） | 只列 `status='ACTIVE'`；關鍵字模糊比對毛孩名稱、編號、飼主姓名；雙擊或確定帶回 |
| BasicsvcDialog | 選基本服務 | basicsvcId、name | 參數 `speciesUid`；只列 `status='ACTIVE'` 且同物種，以 `basicsvcId` 排序；雙擊或確定帶回 |
| ExtrasvcDialog | 選加價服務 | extrasvcId、name | 參數 `speciesUid`；只列 `status='ACTIVE'` 且同物種，以 `extrasvcId` 排序；雙擊或確定帶回 |

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `appointment`。本模組特有的部分：

| 動作 | Method | 路徑 | Request | Response |
|---|---|---|---|---|
| 取得列表 | POST | /graphql（`appointments`） | `filters`、`sort`、`page`、`size`；可篩選、排序的欄位見後端 `AppointmentBase` 的標註。查詢頁指定日期時以 `apptDate` EQ 篩選該日全部狀態；按「顯示全部」時不帶 `filters`；兩者皆不帶 `sort`，由後端預設排序 | `{ items, total }`，每筆帶 `pet`（含 `member`、`species`、`variety` 的名稱）與 `items`（含服務名稱）；未給 `sort` 時依預約日期由新到舊、同日再依預約時間由早到晚排序。共用規則見後端 repo `docs/contracts/api-conventions.md` §5 |
| 某日全部預約 | POST | /graphql（`appointmentsOfDay`） | `apptDate`（`yyyy-MM-dd`） | 該日全部狀態（不分頁），欄位同上，依預約時間排序。首頁行事曆與時段重疊提醒（C-7）使用 |
| 取得新增初始值 | GET | /appointment/create | - | AppointmentEntity（預設：status='BOOKED'、svcPlace='S'、apptDate=今天、apptTime=null、items=[]、ver=null） |
| 載入單筆 | GET | /appointment/{pk} | - | AppointmentEntity，帶 `pet`（含 `member`）與 `items` |
| 儲存（新增+修改） | POST | /appointment/save | AppointmentEntity，`items` 整包送出（未出現的既有列視為刪除） | AppointmentEntity；標題欄位為 `appointmentId`，查詢頁與編輯頁元件覆寫 `titleField`。違反 [appointment.dbml](./appointment.dbml) Table Note 所列檢查回 400 |
| 切換狀態 | POST | /appointment/status | `{ pk, status, ver }` | 更新後的完整 AppointmentEntity；只改 `status`。允許 BOOKED→CANCELLED／NO_SHOW、CANCELLED／NO_SHOW→BOOKED（限 `apptDate` >= 今日），其餘回 400；`ver` 與資料庫不符回 409 |

本模組用到、但屬於其他模組的端點：

- **開單**：`POST /svcorder/fromappointment`，見 `svcorder.md` E 區。
- **快速建檔**：`POST /pet/quickcreate`，body `{ memberName, mobilePhone, petName, speciesUid, sex }`；同一交易內依 C-4 建立（或沿用）會員並建立毛孩，回傳 PetEntity（含 `member`）。

## F. 待確認事項總表

1. 訂單何時開立 — 使用者回覆：客人到店時開單；預約只管到店前，開單後固定為 ARRIVED，不與訂單同步。
2. 預約狀態 — 使用者回覆：BOOKED／ARRIVED／CANCELLED／NO_SHOW；無「待確認」步驟，刪除 PENDING、CONFIRMED、IN_PROGRESS、COMPLETED；刪除 `arrivetime`（即訂單建立時間）。
3. 取消、未到可否改回 — 使用者回覆：可，限預約日期為今日或之後。
4. 未到如何標記 — 使用者回覆：店員手動，不自動。
5. 預約可否修改 — 使用者回覆：BOOKED 期間全部可改，其餘狀態只可改備註。
6. 會員欄位 — 使用者回覆：預約只存毛孩，刪除 `memberuid`，`petuid` 改必填。
7. 新客人來電 — 使用者回覆：只問飼主姓名、手機、毛孩名稱、物種，以快速建檔建立；手機已存在時建在既有會員名下。
8. 服務項目可否為空 — 使用者回覆：可。
9. 查詢頁形式 — 使用者回覆：Grid 加日期篩選，預設空（全部）；不做行事曆。
10. 時段衝突 — 使用者回覆：前端提醒、不阻擋，後端不檢查。
11. 預約編號 — 使用者回覆：A+5碼，`idnum` 種子資料新增 `type='A'`。
12. 預約時間輸入 — 使用者回覆：新開發時間輸入元件，可輸入任意時間。
13. 快速建檔端點歸屬 — 使用者回覆：放 `pet` 模組（`POST /pet/quickcreate`）；`pet.md` E 區需補登。
