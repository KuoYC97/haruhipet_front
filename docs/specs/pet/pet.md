# pet 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供毛孩（寵物）資料的新增、查詢、編輯功能，供店家人員登錄客戶（會員）名下寵物的基本資料（品種、體型、體重、性別、是否結紮、是否植入晶片等），作為後續美容/服務排程與收費的資料基礎。使用者為店家內部操作人員。

## B. 資料結構

完整欄位表見 [pet.dbml](./pet.dbml)。

## C. 業務規則與邊界情況

1. **種類資料取得**：編輯頁載入時呼叫一次 GraphQL `speciesOptions`，前端自行過濾：種類與其子表列（體型、品種、毛質）都只取 `status='ACTIVE'`。物種、品種、毛質下拉與體型判定都用這份資料，不再逐次呼叫 API。
2. **物種建立後不可修改**：新增模式選定物種後，儲存即固定；登打錯誤以停用該筆並重新建檔處理，原因寫在備註。
3. **品種、毛質選項**：只列所選物種底下的啟用項目，另加該毛孩目前已選的那一項（即使已停用），未修改時存檔照常通過；要改選時只能選啟用項目。後端存檔只檢查種類一致，不檢查是否啟用。
4. **選品種帶出建議毛質**：依 `species_variety.coattypeuid` 帶出，可改不強制；該毛質已停用時不帶出。
5. **體型由體重自動判定**：規則見 `species.md` C-5。體重為空時不判定，`sizeUid` 留空；該物種沒有啟用的體型時，體型欄位隱藏。體型不開放手動修改，體重變動時重新判定。
6. **晶片連動**：「是否植入晶片」為「否」時，晶片號碼欄位隱藏並自動清空。
7. **停用取代刪除**：編輯頁不提供刪除，改用「停用／啟用」按鈕切換 `status`；查詢頁顯示全部毛孩，開窗選取（預約、訂單選毛孩）只列啟用的。
8. **同飼主毛孩名稱不可重複**：由後端回 400，前端不檢查，直接顯示後端訊息。
9. **「是否結紮」新增預設為「否」**：單純預設選項，無特別業務含義，不要求使用者主動選擇。
10. **「美容紀錄」頁籤唯讀**：列出本毛孩的服務訂單，不提供新增、修改、刪除，訂單到訂單編輯頁修改。資料採後端分頁，切換到該頁籤時才查詢，換頁、排序時重新查詢；新增模式（尚無 `pk`）不查詢，頁籤顯示空列表。不列 `CANCELLED`（取消）的訂單，由查詢條件排除。
11. **雙擊開啟訂單編輯頁**：雙擊「美容紀錄」的列開啟該訂單的編輯頁（檢視模式 `b`）；已開啟時切換過去，不重複開啟。開分頁的共用方法見 `member.md` D 區「開發前置」第 2 項。

## D. 前端行為需求

### D-1. 查詢頁面：PetQueryComponent

**搜尋**：`app-query-bar` 提供單一關鍵字欄，後端模糊比對毛孩名稱、毛孩編號、飼主姓名；不給關鍵字回全部。

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| petId | 毛孩編號 | 無 |
| name | 毛孩名稱 | 預設排序(asc) |
| species.name | 物種 | 無 |
| variety.name | 品種 | 無 |
| sex | 性別 | 格式化：M→男生、F→女生 |
| member.name | 飼主 | 無 |

預設只顯示啟用；`app-query-bar` 帶「顯示停用」勾選框（`showInactiveToggle` ＋ `includeInactive`），勾選後顯示全部（含停用），由後端依 `includeInactive` 篩選（見 E 區「取得列表」）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 的關鍵字重新查詢；關鍵字框按 Enter 或點放大鏡鈕觸發，`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：PetEditComponent

**工具列**

`app-edit-bar` 設 `[showDelete]="false"`、`[showStatus]="true"`；檢視模式（`b`）顯示一顆按鈕：`status==='ACTIVE'` 顯示「停用」，否則顯示「啟用」；編輯／新增模式不顯示。

**表單欄位表**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| petId | 毛孩編號 | 文字 | - | N | `readonly`；由後端 `IdNumSvc` 自動編號，新增時為空、儲存後才有值 |
| name | 毛孩名稱 | 文字 | - | Y | - |
| sex | 性別 | 單選按鈕 | M=男生, F=女生 | Y | - |
| member | 飼主 | 開窗選取 | dlgComponent=MemberDialog | Y | - |
| birthday | 生日 | 日期 | 不得大於今日 | N | 旁邊有唯讀欄位「年紀」，依生日自動計算並顯示「約X歲X個月大」 |
| speciesUid | 物種 | 下拉選單 | 資料來源：種類（C-1），`value` 取 `pk`、`label` 取 `name` | Y | 僅新增模式可編輯，儲存後唯讀；新增時須先選物種才能選品種、毛質 |
| varietyUid | 品種 | 下拉選單 | 資料來源：所選物種的品種（C-1、C-3），`value` 取 `pk`、`label` 取 `name` | N | 選定後依 C-4 帶出建議毛質 |
| kilogram | 體重(kg) | 整數/數字 | 小數1位，上限 999.9 | N | 變動時重新判定體型（C-5） |
| sizeUid | 體型 | 文字 | 顯示所判定體型的名稱 | N | `readonly`，由體重判定（C-5）；該物種沒有啟用的體型時隱藏 |
| isWafer | 是否植入晶片 | 單選按鈕 | Y=是, N=否 | Y | - |
| microchipNo | 晶片號碼 | 文字 | - | N | 僅「是否植入晶片」為「是」時顯示（C-6） |
| isAlone | 是否單獨留置 | 單選按鈕 | Y=是, N=否 | Y | - |
| isNeutered | 是否結紮 | 單選按鈕 | Y=是, N=否 | Y | - |
| coattypeUid | 毛質 | 下拉選單 | 資料來源：所選物種的毛質（C-1、C-3），`value` 取 `pk`、`label` 取 `name` | N | - |
| rmk | 備註 | 多行文字/備註 | rows=8 | N | - |

編輯頁沒有 `status` 輸入欄位，狀態只能用工具列按鈕切換；`FormGroup` 仍含 `status`，供停用／啟用按鈕判斷目前狀態。本模組無可編輯的明細子表。

**唯讀頁籤：美容紀錄**（規則見 C-10、C-11）

- 放在表單下方，新增 `mat-tab-group`（`class="k-tabgroup"`，比照 `member` 編輯頁），Tab 名稱：美容紀錄
- 表格用 `app-query-grid`（唯讀），不綁定 FormArray，不隨主表存檔
- 資料來源：GraphQL `svcorders(filters: [{ field: "petUid", op: EQ, value: 本毛孩 pk }, { field: "status", op: NE, value: "CANCELLED" }])`

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：依 `svcorder.md` C-2 顯示服務中、待取件、已結帳 |
| orderDate | 服務日期 | 預設排序(desc)；格式化：`yyyy/MM/dd` |
| svcorderId | 訂單編號 | 無 |
| appointment.appointmentId | 來源預約 | 無來源預約時顯示「現場」 |
| totalAmount | 應收總額 | 金額格式 |

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 雙擊列 | 開啟訂單編輯頁 | 路徑 `/svcorder/{pk}`，分頁標題「訂單查詢({svcorderId})」 |

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `pet`。本模組特有的部分：

| 動作 | Method | 路徑 | Request | Response |
|---|---|---|---|---|
| 取得列表 | POST | /graphql（`pets`） | `keyword`（選填，模糊比對毛孩名稱、毛孩編號、飼主姓名）、`includeInactive`、`filters`、`sort`、`page`、`size`；可篩選、排序的欄位見後端 `PetBase`／`PetQry` 的 `@Filterable`／`@Sortable`。`member` 編輯頁「毛孩」頁籤以 `memberUid` 篩選 | `{ items, total }`，每筆帶 `member`、`species`、`variety` 的名稱；未給 `sort` 時依毛孩編號排序。共用規則見後端 repo `docs/contracts/api-conventions.md` §5 |
| 取得新增初始值 | GET | /pet/create | - | PetEntity（預設：sex='M'、isWafer='N'、isAlone='N'、isNeutered='N'、status='ACTIVE'、kilogram=null、birthday=null、ver=null） |
| 載入單筆 | GET | /pet/{pk} | - | PetEntity |
| 儲存（新增+修改） | POST | /pet/save | PetEntity | PetEntity（標題欄位為 `name`）；違反 [pet.dbml](./pet.dbml) Table Note 所列檢查回 400 |
| 切換狀態 | POST | /pet/status | `{ pk, status, ver }` | 更新後的完整 PetEntity；只改 `status`；`ver` 與資料庫不符回 409 |
| 快速建檔 | POST | /pet/quickcreate | `{ memberName, mobilePhone, petName, speciesUid, sex }` | 新建的 PetEntity（含 `member`），另帶 `existingMember`：沿用既有會員為 `true`，否則 `false`。同一交易內建立會員與毛孩；`mobilePhone` 已有會員使用時不建會員，毛孩建在該會員名下（忽略 `memberName`）。供 `appointment`、`svcorder` 的快速建檔視窗使用 |

## F. 待確認事項總表

1. `ver` 樂觀鎖 — 使用者回覆：後端繼承 `VersionedEntity`。
2. 同飼主毛孩名稱重複 — 使用者回覆：DB 加唯一約束，後端回 400，前端不檢查。
3. `petId`／`updatetime` 是否顯示 — 使用者回覆：`petId` 唯讀顯示；`updatetime` 不顯示。
4. `GET /pet/list` 忽略查詢參數 — 使用者回覆：做單一關鍵字搜尋，見 E 區。
5. 刪除毛孩 — 使用者回覆：停用取代刪除，見 C-7。
6. 物種欄位 — 使用者回覆：存 `species.pk`（`speciesuid`），建立後不可修改。
7. 「是／否」欄位值 — 使用者回覆：`Y`／`N`，`svcorder.isnew` 同。
8. 體型 — 使用者回覆：唯讀，由體重判定；`kilogram` 預設 null。
9. `GET /species/list` 是否帶出 `sizes`、`varieties`、`coats` 子表 — 使用者回覆：帶出，由後端維持。
10. 美容紀錄放在毛孩還是會員 — 使用者回覆：以毛孩為主（本頁「美容紀錄」頁籤）；會員頁另有唯讀「消費紀錄」頁籤，見 `member.md`。紀錄本身即服務訂單（`svcorder`），不另建資料表。
11. 美容紀錄是否列取消的訂單 — 使用者回覆：不列。
12. 美容紀錄排序 — 使用者回覆：依服務日期由新到舊。
