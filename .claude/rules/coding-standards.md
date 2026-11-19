# Coding Standards

新增/修改程式碼適用，既有未觸碰程式碼不追溯。

> **本檔案只記錄跟 Angular 官方慣例（`angular-developer` skill）不同、或該 skill 未涵蓋的規則，以及既有程式碼的現況落差記錄；通用 Angular 寫法依 `angular-developer` skill 指引即可，不重複說明。**

## TypeScript 型別安全

- 禁止使用 `any`；禁止用 `unknown as any` 繞過型別檢查。
- 非必要不使用 `!`（非空斷言），改用 `?.` 或 `if` 判斷式。
- 型別無法預先確定時用 `unknown` 加型別守衛（`value is T`）收窄，不要退回 `any`。

## RxJS 訂閱

- **比官方更嚴格**：禁止使用 `Subject`、`BehaviorSubject`、`ReplaySubject`（除非有明確理由且與使用者討論過）。Angular 官方不禁止這三者，本專案刻意收斂成 Signal-first，減少「同一份狀態兩套機制維護」的風險。
- 絕對禁止巢狀訂閱（`.subscribe()` 內部再呼叫 `.subscribe()`）；非 `HttpClient` 的長期訂閱，新增/修改時必須在不再需要時退訂：一般用 `takeUntilDestroyed()`；在 `effect` 內依 signal input 建立的訂閱，用 `effect` 的 `onCleanup`。
- `EditSuper`/`QuerySuper` 對 HTTP 呼叫多數直接 `.subscribe()`（HTTP 為 one-shot，不需退訂）；既有 `dialogRef.afterClosed().subscribe()`/`valueChanges.subscribe()` 未加 `takeUntilDestroyed` 的現況見 `docs/frontend-todo.md`，此規則不追溯既有程式碼。

## 第三方套件型別化（`angular-developer` skill 未涵蓋）

- AG Grid v35：`ColumnDef`、`RowData` 給明確 TypeScript interface。

## Tailwind CSS（比官方 Tailwind 整合指引更嚴格的專案規定）

- 遵守 Tailwind 官方 Prettier 插件排序（Layout → Flex → Spacing → Colors）。
- 禁止 Arbitrary values（如 `w-[327px]`、`bg-[#123456]`），除非無法用既有 Theme 變數或 `kstyle.scss` 表達。
- 單一元素 Tailwind class **超過 15 個**，或樣式組合在多處重複出現時，強制封裝：提取為共用 CSS class 並在 SCSS 中使用 `@apply`，或拆解為獨立 Angular 子元件。
- 禁止使用 `!important`。

## 依賴注入（DI）——比官方更嚴格的專案規定

全面使用 `inject()`（`protected apiService = inject(ApiService)` 這種類別屬性寫法），**禁止新程式碼使用 constructor injection**，唯一例外是 `app.component.ts` 的 `constructor(private translate: TranslateService)`（根元件，設定預設語系用，既有程式碼不追溯）。

## Input / Output

- 單向輸出：使用 `output()`，禁止 `EventEmitter`。
- 雙向綁定：使用 `model()`。

## 存取修飾詞

Template 綁定的方法與變數可以是 `public` 或 `protected`（Angular 官方支援 `protected` 供同元件 template 綁定），只有 `private` 不可以（Angular 無法從 template 存取）。

## Model + FormGroup（專案專屬 pattern，`angular-developer` skill 未涵蓋）

新增/修改模組的 `*.model.ts` 固定包含一個 `XxxEntity` interface 和一個 `xxxFormGroup(fb: FormBuilder)` function（例：`pet.model.ts` → `PetEntity` + `petFormGroup`）。Edit 元件直接 `form = xxxFormGroup(this.fb)`，不在元件內重複定義。

- Interface 必填欄位不加 `?`，選填欄位加 `?`（依規格書/決策紀錄的必填欄判斷），且必須與 FormGroup 的 `Validators.required` 一致。
- `ver` 是後端樂觀鎖欄位，前端不給預設值也不加驗證：`ver: [null as number | null]`。載入資料時由 `patchValue` 填入後端回傳值，存檔時原樣送回。
- 含子表的模組，FormArray 也寫在 factory 裡（例：`code.model.ts` 的 `items: fb.array([])`），Edit 元件只負責 `push` 明細。
- 型別（Interface）與子表型別的命名規則見 `.claude/rules/naming.md`。

範例（參考既有 `extrasvc.model.ts` 風格）：

```typescript
export interface XxxEntity {
  pk?: string;
  name: string;       // 必填 → 不加 ?
  size?: string;      // 選填 → 加 ?
  price: number;
  ver?: number;
}

export function xxxFormGroup(fb: FormBuilder) {
  return fb.group({
    pk:    [null as string | null],
    name:  [null as string | null, Validators.required],  // 必填加 Validators.required
    size:  [null as string | null],
    price: [0, Validators.required],
    ver:   [0],
  });
}
```

## ControlValueAccessor（專案專屬清單）

所有 `components/forms/inputs/` 下的自訂輸入元件（`app-input-number`、`app-input-date`、`app-input-time`、`app-input-select`、`app-input-popup`、`app-input-checkbox`）都完整實作 CVA（`writeValue`/`registerOnChange`/`registerOnTouched`/`setDisabledState`），並透過 `NG_VALUE_ACCESSOR` + `forwardRef` 註冊。

## 共用元件文件（JSDoc，專案專屬規定）

`components/` 下的共用元件（`shared/` 與 `forms/inputs/`）與 `dialogs/` 下的業務彈窗新增或修改時，必須補上 JSDoc `@example`，說明用途並附至少一個 HTML 使用範例（含對應的 TS 資料格式範例，如 `options` 的物件結構）。`dialogs/` 元件的 JSDoc 須涵蓋其 Grid 顯示欄位與操作行為（對應規格書 D-3 的內容，見 `.claude/rules/spec-format.md`）。`pages/` 下的頁面元件與 `super/` 下的抽象類別不強制寫 JSDoc。

## API 呼叫（專案專屬慣例，`angular-developer` skill 未涵蓋）

統一透過 `ApiService`（`services/api/api.service.ts`），`get/post/put/delete/patch` 皆帶 `withCredentials: true`。純文字回應（如刪除 API）用專屬的 `postText()`。

GraphQL 查詢透過 Apollo Angular（`inject(Apollo)`，設定在 `core/services/graphql/apollo.config.ts`，已帶 `withCredentials` 並走 `HttpClient`）。列表查詢由 `QuerySuper`／`ListDialogBase` 處理，取得策略一律 `network-only`。`errors[]` 由 ErrorLink 交給 `ApiService.notifyGraphQlError()` 統一提示，元件內不另外彈訊息。

**錯誤處理分兩層**：使用者提示由 `ApiService.handleError()` 的 `MatSnackBar` 統一負責，顯示後端 Problem Details 的 `detail`，讀不到才依 status 用固定文案（0=連線問題／401=逾期／403=無權限／404=找不到／409=資料被他人修改／4xx=請求有誤／5xx=伺服器錯誤），不要在元件內另外彈訊息；失敗屬正常情況的請求（如確認登入狀態）傳 `silent: true` 不跳訊息；欄位驗證失敗的 `errors` 由 `EditSuper.onSave()` 標到表單控制項（`server` 錯誤），`app-form-field` 自動顯示；**每個 `.subscribe()` 都必須有 `error` callback**（至少 `console.error('Xxx error:', err)` 留下可追查紀錄），少了它錯誤會變成 unhandled rejection。

命名慣例見 `.claude/rules/naming.md`。後端側對應的 status code 語意約定見後端 repo `docs/contracts/api-conventions.md` §2。

## 禁止清單快速參考

| 類別 | 禁止項目 |
|---|---|
| 模組 | `NgModule` |
| RxJS | `Subject`、`BehaviorSubject`、`ReplaySubject`（比官方更嚴格）、nested subscribe |
| Output | `EventEmitter` |
| 型別 | `any`、`as any`、非必要 `!` |
| 生命週期 | `implements OnDestroy` + `destroy$` 手動退訂模式 |
| 樣式 | `!important` |
| 存取 | `private` 標示在 Template 綁定的成員上（`protected` 可以） |
| DI | Constructor injection（除 `app.component.ts` 既有例外） |
| 元件 API | 猜測共用元件的 `input()`/`output()`/`model()` 名稱（找不到 JSDoc/現存範例時應停下詢問，不可自行猜測） |
