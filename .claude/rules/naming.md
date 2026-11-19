# Naming

跨層命名（DB／後端路徑／前端）與前端側命名的唯一權威。後端 repo 唯讀遵守本檔；後端內部的類別命名（`Svc` 後綴等）不在此，見後端 repo `CLAUDE.md`。

當初為什麼這樣定見 [ADR 0003](../../docs/adr/0003-naming-convention.md)，那份只記決策脈絡、不記規則。

## 跨層轉寫

每個業務模組有唯一的概念名 `{名稱}`：**全小寫、無底線、無連字號**。各層照下表轉寫，**禁止同義詞替換**（`svc` vs `service`）與**截斷**（`basic` vs `basicsvc`）。

| 層 | 規則 | 範例 |
|---|---|---|
| DB 主表 | `{名稱}` | `basicsvc` |
| DB 子表 | `{主表名}_{子概念}` | `basicsvc_price` |
| 後端 package | `{名稱}` | `basicsvc` |
| 後端 `@RequestMapping` | `/{名稱}` | `/basicsvc` |
| 前端路由 | `{名稱}/{頁面}` | `basicsvc/query` |
| 前端目錄 | `pages/{名稱}/{頁面}/` | `pages/basicsvc/query/` |
| 前端元件檔名 | `{名稱}{頁面}.component.ts`／`.html`／`.scss` | `basicsvcquery.component.ts` |
| 前端 model 檔名 | `{名稱}.model.ts` | `basicsvc.model.ts` |
| 前端 GraphQL 查詢定義檔名 | `{名稱}.graphql.ts` | `basicsvc.graphql.ts` |
| 前端型別 | 首字母大寫 ＋ `Entity`；底線後首字母亦大寫 | `BasicsvcEntity`、`BasicsvcPriceEntity` |
| 前端 FormGroup 函式 | `{名稱}FormGroup` | `basicsvcFormGroup` |

**前端路由與後端 `@RequestMapping` 是硬性契約**：`EditSuper` 的 `basePath` 直接從瀏覽器 URL 切出模組名組 REST API 路徑，兩邊不一致則該模組的載入、新增、存檔等 API 全部 404。`QuerySuper` 也有一份 `basePath`（兩者各自實作），只用來組開新增、編輯分頁的前端路徑；列表查詢走 GraphQL，不依模組名組路徑。

## 底線只代表從屬關係

**表名**出現底線，就代表它是底線前那張表的子表（欄位名不受此限）。因此獨立模組一律無底線：`pet_size_range` → `petsize`、`id_num_count` → `idnum`、`homevisit_rate` → `homevisit`、`variety_surcharge` → `varietyfee`。

## FK 欄位

預設 `{被參照表}uid`（例：`memberuid`、`petuid`）。

被參照表名稱無法表達用途時，改用**角色名**＋`uid`——例如 `species_variety.coattypeuid` 指向 `species_coat`，表示建議毛質，不叫 `species_coatuid`。同一張表被同一張表參照多次時，必須用角色名區分。

## 欄位名大小寫

DB 與 DBML 用**全小寫、不分詞**（`nodeid`、`parentid`、`createtime`）；API JSON 與前端 Model 用 **camelCase**（`nodeId`、`parentId`、`createTime`）。後端 Entity 的 `@Column(name = "...")` 是兩者的轉接點。

## 前端目錄分兩區

| | `pages/`、`models/` | `shared/`、`core/`、`dialogs/` |
|---|---|---|
| 大小寫與連字號 | 全小寫、不用連字號（`basicsvcedit.component.ts`） | kebab-case（`edit-bar.ts`、`input-number/`、`code-dialog/`） |
| `.component` 後綴 | 一律帶（`petedit.component.ts`） | 一律不帶（`edit-super.ts`） |
| 為什麼 | 名稱要與 DB／後端／路由跨層對齊 | 純前端元件，不涉及跨層對齊 |

## 類別與函式

- **類別**：PascalCase；模組名的部分照轉寫表，**只有首字母大寫**——`BasicsvcEditComponent`，不是 `BasicSvcEditComponent`。
- **函式**：camelCase，模組名的部分同上。
- **Entity 型別**：與對應 model 檔名一致，不需與後端 Java 實體名稱相同。子表型別用 `{主表}{子概念}Entity`，不要一律叫 `XxxItemEntity`。

## `app-` 與 `k-` 前綴分軌

兩個前綴各管一邊，**不可互換**：

| | 前綴 | 範圍 |
|---|---|---|
| 元件 selector | `app-` | 全部元件，與 `eslint.config.js` 的 `component-selector` 規則一致。不要用 `k-` 或無前綴 |
| 全域 CSS class 與 SCSS 變數 | `k-` | `src/app/scss/kstyle.scss` 定義的共用樣式（`k-input`、`k-form`、`k-barbutton`、`k-tabgroup`）與其變數（`--k-input-*`） |

看到 `k-input` 不是待清理的遺留物，是現行慣例；新增全域共用樣式沿用 `k-`，元件 selector 一律 `app-`。

## i18n key

`public/i18n/zh-TW.json`／`en.json` 兩層結構，兩份檔案的 key 必須完全一致。

- **頂層**＝該畫面或元件的名稱，跟著程式碼的分區規則走：模組頁面用模組名（`admin`、`member`），`shared/`／`dialogs/` 元件用 kebab-case（`edit-grid`、`user-menu`）。跨畫面共用的字串放 `common`。
- **第二層**＝snake_case（`confirm_delete`、`login_time`、`summary_title`）。

頁面改名時，i18n 頂層 key 要同步改（等同改頁面名稱的一部分，不是選用的收尾）。

## 例外

- `pages/test/` 是開發用 sandbox，非業務模組，不套用 `pages/{名稱}/{頁面}/` 結構規則。
