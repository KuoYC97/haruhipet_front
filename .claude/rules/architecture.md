# Architecture

本檔案涵蓋資料夾結構、繼承基底類別、路由、ChangeDetectionStrategy。命名規則（含 Selector 前綴）全部在 `.claude/rules/naming.md`，本檔不重複。

## 資料夾結構

```
src/app/
├── app.routes.ts / app.config.ts / auth.interceptor.ts   # 全域設定、路由、HTTP 攔截器
├── core/
│   ├── guards/          # login.guard.ts
│   ├── services/        # 全域服務：`ls src/app/core/services`（皆 Signal-based）
│   └── super/           # Query/Edit 頁面共用的抽象基底類別（query/、edit/）
├── models/              # 每模組一個 *.model.ts（Entity interface + FormGroup factory）
├── scss/                # 全域樣式（kstyle.scss）
├── shared/
│   ├── query/           # query 頁面專用：query-bar、query-grid
│   ├── edit/            # edit 頁面專用：edit-bar、edit-grid、edit-dialog、confirm-dialog、forms/（form-field、inputs/）
│   └── layout/          # 頁面外框，query 與 edit 皆使用，故不歸在 query/ 或 edit/ 底下
├── dialogs/             # 業務用彈窗（app-member-dialog、app-code-dialog），供 app-input-popup 開啟
└── pages/               # 業務頁面，結構為 pages/{名稱}/{頁面}/，規則見 naming.md
    ├── login/  main/（含 header/（內含 user-menu）、sidebar、home）
    ├── admin/ member/ pet/ code/ basicsvc/ extrasvc/   # 各含 query/ 與 edit/
    └── test/            # 開發用 sandbox，非業務模組，不套用 pages 結構規則
```

- `models/`、`dialogs/` 不歸入 `shared/`：`models/` 是跨頁面共用的資料契約而非共用 UI 元件，`dialogs/` 是帶明確業務語意的彈窗而非通用元件，兩者性質都跟 `shared/` 的定義（通用、無業務邏輯的展示型元件）不同。
- `pages/` 下每個模組至少有 query（列表）+ edit（新增/檢視/編輯共用一頁，靠 `?mode=a|m|b` 切換），新模組應遵循同樣的配對；頁面不限於這兩種，有需要時可再加（如預約管理的月曆視圖）。
- `core/services/tab/` 的 `addTab()`：對已開啟的路徑會靜默忽略（不更新現有 tab 的 label/內容），這是已知行為，非 bug，設計新流程時要注意。

## 繼承基底類別

Query 頁面繼承 `QuerySuper<T>`（`core/super/query/query-super.ts`），Edit 頁面繼承 `EditSuper<T>`（`core/super/edit/edit-super.ts`），兩者都是 `@Directive()` 抽象類別（不能是 `@Component`）。子類別必須提供 `abstract` 成員（`colDefs` / `form`），常見覆寫點是 `setFormData()`（處理 FormArray 明細）與 `ngOnInit()`（記得呼叫 `super.ngOnInit()`）。

`EditSuper` 另有 `isSubmitting` Signal，save/delete 進行中為 `true`，用於防止重複提交，可綁定至模板（如禁用按鈕）。

> **Code Review 提醒**：審查涉及 `QuerySuper`/`EditSuper` 的程式碼時，不要因為不了解這個繼承設計就建議拆掉或抽 Service，除非真的發現重複業務邏輯（單純架構上的重複，如兩者都各自實作一份路由/分頁邏輯，是可以指出的，但不等於「應該抽 Service」）。

**列表查詢走 GraphQL**：`QuerySuper` 以 GraphQL 後端分頁取資料，子類別提供 `listConfig`（查詢定義）與 `searchArgs()`（篩選條件），`app-query-grid` 傳 `[pageFetcher]`、`[colDefs]="gridColDefs"`。開窗元件繼承 `ListDialogBase<T>`（`dialogs/list-dialog-base.ts`），同樣後端分頁。查詢定義在元件內以 `graphQlList()`（`core/services/graphql/graphql-page.ts`）組出，只寫查詢名稱、欄位、排序與額外參數，樣板為 `pages/admin/query/adminquery.component.ts`；下拉、選單等不分頁的整份資料由 `XxxOptionsService` 提供。Apollo 設定見 `core/services/graphql/apollo.config.ts`；後端分工規則見後端 repo `docs/contracts/api-conventions.md` §5。

`EditSuper` 對後端 REST API 的呼叫路徑由基底類別依模組名自動組出，頁面不自己寫路徑；`QuerySuper` 也從網址切出模組名（`basePath`），用於開新增、編輯分頁的路徑。兩個基底類別**各有一份彼此獨立的實作**（`query-super.ts`、`edit-super.ts` 的 `basePath`，`EditSuper` 不繼承 `QuerySuper`）：

| 基底類別方法 | 端點 |
|---|---|
| `QuerySuper.fetchGridData()` | `POST /graphql`（`listConfig` 指定的列表查詢） |
| `EditSuper.createData()` | `/create` |
| `EditSuper.loadData()` | `/{pk}` |
| `EditSuper.onSave()` | `/save` |
| `EditSuper.onDelete()` | `/delete`（純文字回應，用 `postText()`，一般 `post()` 會解析 JSON 而失敗） |

Method、request/response 細節與 status code 語意的權威在後端 repo `docs/contracts/api-conventions.md` §1，不在此重複。

## 命名慣例

全部在 `.claude/rules/naming.md`——跨層轉寫表、底線語意、FK 欄位、欄位名大小寫、前端目錄分兩區、類別／函式／型別、`app-`／`k-` 前綴、i18n key。本檔不重複。

## 路由

`app.routes.ts` 全面使用 `loadComponent`（lazy loading），沒有 eager import 的 feature 頁面。（`LoginComponent`、`MainComponent` 兩個殼層/入口頁例外，是 eager import，但它們不算 feature 頁面。）

路由名就是基底類別算出的 `basePath`，直接決定 API 路徑，**必須與後端 `@RequestMapping` 完全一致**，否則所有 API 呼叫 404。

## ChangeDetectionStrategy（OnPush）

尚未設定的既有元件：`grep -rL ChangeDetectionStrategy src --include='*.component.ts'`。規則：

1. **新建立的元件**：一律在 `@Component` 加上 `changeDetection: ChangeDetectionStrategy.OnPush`。
2. **既有元件**：不強制補上。除非該次任務本來就有理由要動到那個元件（重構、修 bug 等），否則不要單純為了「順手補 OnPush」去改動既有元件。
3. **使用 OnPush 時的注意事項**：
   - Signal（`input()`、`signal()`、`computed()`）本身的變更會自動觸發偵測，不受 OnPush 影響，本專案的 Signal-first 慣例可以直接沿用。
   - 若透過一般物件／陣列（非 Signal）傳入子元件，子元件只有在收到**新的物件參照**時才會重新渲染；直接 mutate 原物件內容（例如 `arr.push(x)`、`obj.foo = 1`）不會觸發變更偵測，必須建立新的參照（例如 `this.arr = [...this.arr, x]`、`this.obj = { ...this.obj, foo: 1 }`）。
   - 在 `.subscribe()` callback 內更新畫面用到的欄位時，改用 Signal 的 `.set()` / `.update()`（本專案既有慣例），OnPush 下才會正確反映到畫面；直接賦值一般（非 Signal）欄位可能不會觸發重新渲染。
