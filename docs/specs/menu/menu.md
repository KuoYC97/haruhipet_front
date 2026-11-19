# menu 模組規格書

> 格式定義見 `.claude/rules/spec-format.md`；命名規則見 `.claude/rules/naming.md`。

## A. 背景/需求描述

提供店家管理者維護系統側邊選單的結構——包含目錄分組、各功能頁面的入口、顯示順序與圖示。新模組上線時在此新增一筆即可出現在選單，不需要修改程式碼。節點分為「目錄」與「頁面」兩種：目錄只作分組用途、不可點擊；頁面指向系統中實際存在的路由，路徑從系統既有路由清單選取，避免指向不存在的頁面。停用的節點與其底下的整棵子樹都不會出現在側邊選單，但仍保留在維護清單中可隨時啟用。

## B. 資料結構

見 [menu.dbml](./menu.dbml)。

## C. 業務規則與邊界情況

1. **節點種類為 UI 層的跨欄位連動**：編輯頁以「節點種類」單選讓使用者表達意圖（資料庫沒有這個欄位，`path` 為 null 即目錄節點）。選「目錄」時清空並隱藏 `path`、`type`、`parentid` 三個欄位——這三者在目錄節點上都恆為 null。
2. **側邊選單只放查詢／視圖頁的入口**：編輯頁（新增、修改）不做成選單項目，一律從查詢頁的「新增」或點選資料列進入。
3. **首頁（`/main`）不是選單項目**：登入後的落點，內容為當日預約行程與月曆的唯讀概覽（資料來自 `appointment`），由 header logo 進入，不佔分頁；可操作的預約視圖是 `appointment/query`。

### 側邊選單消費端需求

側邊選單是本模組資料的使用方，實作不在 `pages/menu/` 底下，但以下四條是本模組資料能否正確呈現的驗收條件：

1. **先建完整棵樹，再剪掉 `status` 不是 `ACTIVE` 的節點連同其子樹**。順序不可顛倒——建樹前先過濾會讓子節點因為找不到父節點而跳到第一層。
2. **剪枝後移除沒有子節點的目錄節點**，否則側邊選單會留下點了沒反應的空目錄。
3. **同層依 `seq` 遞增排序**，`seq` 相同時以 `nodeid` 遞增排序。
4. **逃生門**：剪枝並移除空目錄後，樹中找不到 `path` 為 `/menu/query` 的節點時（含 `menuOptions` 回空陣列或請求失敗），在第一層最後注入一筆寫死的 `/menu/query` 節點，避免停用、誤刪或資料建錯時失去選單管理入口；樹中已有該節點時不注入（會出現重複項目）。

### 初始選單資料

選單結構以本表為準，`01-schema.sql` 種子資料與 migration 照本表寫。只建立 `app.routes.ts` 已有對應路由的項目，標「未建」者於該模組上線時新增。

| 分類 | 節點代碼 | 項目 | 路由 | icon | seq | 資料表 |
|---|---|---|---|---|---|---|
| 👥 客戶管理 | `dir_member` | | | `people` | 10 | |
| | `root_member` | 會員資料 | `/member/query` | `person` | 1 | `member`（子表 `member_emr` 在編輯頁內） |
| | `root_pet` | 毛孩資料 | `/pet/query` | `pets` | 2 | `pet` |
| 📅 預約管理 | `dir_appointment` | | | `calendar_month` | 20 | |
| | `root_appointment` | 預約查詢 | `/appointment/query` | `event` | 1 | `appointment`（子表 `appointment_item`） |
| 📋 服務訂單 | `dir_svcorder` | | | `receipt_long` | 30 | |
| | `root_svcorder` | 訂單查詢 | `/svcorder/query` | `list` | 1 | `svcorder`（子表 `svcorder_item`、`svcorder_style`） |
| 🐾 服務定價 | `dir_pricing` | | | `payments` | 40 | |
| | `root_basicsvc` | 基本服務定價 | `/basicsvc/query` | `content_cut` | 1 | `basicsvc` + `basicsvc_price` |
| | `root_extrasvc` | 加價服務定價 | `/extrasvc/query` | `add_circle` | 2 | `extrasvc` + `extrasvc_price` |
| | `root_homevisit` | 到府費率 | `/homevisit/query` | `directions_car` | 3 | `homevisit` |
| 🗂️ 基礎資料 | `dir_master` | | | `inventory_2` | 50 | |
| | `root_species` | 寵物種類設定 | `/species/query` | `category` | 1 | `species`（子表 `species_size`、`species_variety`、`species_coat`） |
| | `root_style` | 造型設定 | `/style/query` | `style` | 2 | `style`（子表 `style_item`） |
| ⚙️ 系統設定 | `dir_system` | | | `settings` | 60 | |
| | `root_admin` | 帳號 | `/admin/query` | `manage_accounts` | 1 | `admin` |
| | `root_menu` | 選單管理 | `/menu/query` | `menu` | 2 | `menu` |
| | `root_code` | 共用代碼 | `/code/query` | `code` | 3 | `code` + `code_item` |

本版不列入選單：儲值/票券、財務、健康評估。

## D. 前端行為需求

### D-1. 查詢頁面：MenuQueryComponent

**Grid 顯示欄位表**

| 欄位key | 標題 | 排序/格式化規則 |
|---|---|---|
| status | 狀態 | 格式化：ACTIVE→啟用、INACTIVE→停用 |
| nodeid | 節點代碼 | 無 |
| parentid | 上層節點 | 主要排序(asc，第一層在前)；格式化：顯示後端帶出的上層節點 `label` 而非 `nodeid`；第一層節點為空白 |
| label | 顯示名稱 | 無 |
| path | 路由路徑 | 無（空值即目錄節點） |
| seq | （不顯示） | 隱藏欄位，次要排序(asc) |

Grid 是維護用清單，依 `parentid` 的 `nodeid` 字母序分組（第一層在前）、組內依 `seq`，排序結果不等同側邊選單的呈現順序。這個預設排序由後端處理（表格一次只能送一個排序欄位給後端），欄位不標預設排序。

預設只顯示啟用；`app-query-bar` 帶「顯示停用」勾選框（`showInactiveToggle` ＋ `includeInactive`），勾選後顯示全部（含停用），由後端依 `includeInactive` 篩選（見 E 區第 2 項）。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 新增 | onAdd() | 開啟編輯頁新增模式 |
| 查詢 | fetchGridData() | 依 `app-query-bar` 重新查詢；`showSearch` 維持預設 `false` |
| 雙擊列 | onRowDoubleClicked($event) | 開啟編輯頁檢視/編輯模式 |

### D-2. 編輯頁面：MenuEditComponent

**表單欄位表**

| 欄位 | 標題 | 功能 | 參數 | 必填 | 備註 |
|---|---|---|---|---|---|
| （UI 專用） | 節點種類 | 單選按鈕 | 目錄, 頁面 | Y | 不對應資料庫欄位；載入既有資料時依 `path` 有無推導。特殊邏輯：選「目錄」時清空並隱藏 `path`、`type`、`parentid`；修改模式下該節點有子節點（清單中有其他節點的 `parentid` 等於本節點的 `nodeid`）時，鎖定為「目錄」 |
| nodeid | 節點代碼 | 文字 | - | Y | 只允許小寫英文、數字、底線，不符時欄位下方紅字「節點代碼只允許小寫英文、數字、底線」並擋下存檔。修改模式 `readonly`（改動會讓子節點的 `parentid` 全部失效） |
| label | 顯示名稱 | 文字 | - | Y | - |
| parentid | 上層節點 | 下拉選單 | 資料來源：`menuOptions` 中 `path` 為空、且自身 `parentid` 也為空、`status` 為 ACTIVE 的節點，`value` 取 `nodeid`、`label` 取 `label`；編輯既有節點時排除自己；載入時原本的上層節點已停用則保留，`label` 後加「（停用）」 | N | 留空為第一層 |
| path | 路由路徑 | 下拉選單 | 資料來源：`app.routes.ts` 攤平後排除 `''`／`**`／`login`／`main`／`test/query` 與含 `:pk` 者，選項值補上前導斜線；另排除 `menuOptions` 中已被其他節點使用的 `path`（本節點自己的保留） | 條件 | 節點種類為「頁面」時必填 |
| type | 頁面型態 | 文字 | - | N | `readonly`。特殊邏輯：選取 `path` 時自動帶出路徑最後一段 |
| icon | 圖示 | 下拉選單 | 資料來源：元件內寫死的常用 Material icon 清單，選項同時顯示圖示與名稱 | Y | 特殊邏輯：旁邊即時預覽選中的 icon |
| seq | 排序 | 整數/數字 | - | Y | 同層排序 |
| status | 狀態 | 單選按鈕 | ACTIVE=啟用, INACTIVE=停用 | Y | - |

本模組無明細子表。

**操作行為表**

| 動作 | 對應方法 | 說明 |
|---|---|---|
| 刪除 | onDelete()（覆寫） | 該節點有子節點時，提示原因並中止，不彈確認框、不送請求；否則沿用基底類別流程 |

## E. 後端 API 契約

依後端 repo `docs/contracts/api-conventions.md` §1 的固定慣例，`{module}` = `menu`，5 支端點形狀與其他模組相同。本模組特有的部分只有三項：

1. **`GET /menu/create` 的預設值**：`status='ACTIVE'`、`seq=0`、`ver=null`。
2. **列表改用 GraphQL**（無 `GET /menu/list`）：查詢頁用 `menus`（後端分頁，每筆帶上層節點 `parent`；未給 `sort` 時依上層節點、第一層在前，再依 `seq` 排序）；側邊選單與編輯頁用 `menuOptions`（不分頁，全部節點含停用），不可過濾 `status`——維護頁需要看到停用節點才能改回啟用，側邊選單的過濾由消費端負責（見 C 區）。共用規則見後端 repo `docs/contracts/api-conventions.md` §5。
3. **`/save` 的標題欄位是 `label`**：`menu` 沒有 `name` 欄位，`EditSuper.titleField` 覆寫為 `'label'`。

`/save`、`/delete` 違反 [menu.dbml](./menu.dbml) 所列的結構規則、唯一約束與欄位約束時，後端一律回 400。格式（如 `nodeid` 的字元限制）只由前端 D-2 把關。

## F. 待確認事項總表

無。
