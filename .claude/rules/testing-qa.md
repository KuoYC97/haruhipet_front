# Testing & QA

本檔案定義驗證標準（`ng build`/`ng lint`/`ng test` 的通過門檻）、Jest 撰寫規範、TDD 折衷規則（業務邏輯用/CRUD 骨架不用）。

## 驗證規則

修改程式碼後 `ng build` 必須成功。

`ng test` **必須全數通過**。基準線是全綠，出現任何紅字都視為當次改動造成，不跟歷史數字比對。

`ng lint` **必須全綠**，標準同 `ng test`。要放寬規則時改 `eslint.config.js` 並寫明理由，不要用 `eslint-disable` 註解。

**環境例外**：若在 Linux sandbox 環境執行 `ng test`，可能因 `esbuild` 平台限定二進位檔（如 darwin-arm64 vs linux-arm64）導致全部測試套件無法啟動——這是環境問題，非程式碼問題，須在實際開發機上確認才有意義。

## 自動化執行

- commit 前：`.husky/pre-commit` 觸發 `lint-staged`，檢查項目以 `lint-staged.config.js` 為準。
- CI：repo 上層的 `.gitlab-ci.yml`（`unittest`、`lint` job）。

## Jest 單元測試規範

**執行方式**：`npx ng test` 跑全部；`--test-path-pattern "<檔名>"` 只跑符合的檔；`--only-changed` 只跑受 git 異動影響的測試。不要用 `--find-related-tests`（builder 轉換參數時格式錯誤，會變成跑全部）；不要直接呼叫 `npx jest`（缺 Angular 的 transform 設定，babel 解析階段全數失敗）。

撰寫規範：

- **框架**：使用 Jest，嚴禁 Jasmine 語法（用 `.toBe(true)` 取代 `.toBeTrue()`）。
- **Signal 測試**：使用 `fixture.componentRef.setInput('propName', value)` 觸發變更。
- **Material 元件**：`TestBed` 必須引入 `NoopAnimationsModule`。
- **多國語系依賴**：若元件 Template 有使用到 pipe 或語系相關功能，必須在 `imports` 加入 `TranslateModule.forRoot()`。
- **外部依賴**：所有 `ApiService`、`MatDialog` 等，必須在 `providers` 中 Mock，嚴禁發起真實 HTTP 請求。
- **樣式測試禁止**：不驗證 Tailwind class 名稱，只驗證業務邏輯（`disabled`、`aria-*` 狀態、內容文字）。

## TDD 折衷規則

- **業務邏輯**（計算、驗證、狀態轉換，例如儲值金級距換算、到府費率公里數計費、體型代碼表驗證規則）：開發前先跟使用者確認要測的 seam（對外邊界，如某個 method、某個 Component 的 public API），確認後走 `tdd` skill 的紅→綠循環——一次一個 seam、一個失敗測試、剛好夠通過的最小實作，不一次寫完全部測試（Horizontal slicing 是反面教材）。
- **CRUD 頁面骨架**（`QuerySuper`/`EditSuper` 的 list/get/save/delete glue code）：不套用 TDD，維持 `frontend-develop` 一次性產出整頁的既有節奏——這類程式碼多是呼叫 `ApiService` 的樣板，TDD 效益低（需大量 mock `ApiService`/`MatDialog`）。
- 重構不算在紅→綠循環裡，屬於 `/code-review` 審查階段的事。
