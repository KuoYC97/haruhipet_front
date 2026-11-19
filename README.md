# haruhipet_front

HaruhiPet ERP（寵物美容／店務 ERP）前端，Angular Standalone 專案。

開發規則見 `CLAUDE.md`（索引）與 `.claude/rules/`；業務詞彙見 `CONTEXT.md`。

## 指令

| 指令 | 說明 |
|---|---|
| `ng serve` | 本機開發伺服器，`http://localhost:4200/`，改檔自動重載 |
| `ng build` | 建置，產出在 `dist/` |
| `ng test` | 單元測試。本專案用 [Jest](https://jestjs.io)（透過 `@angular-builders/jest`），不是 Karma |
| `ng lint` | ESLint |

通過門檻見 `.claude/rules/testing-qa.md`。目前沒有 E2E 測試。

## 產生新檔案

`ng generate component` 一律產出 `.component.ts` 後綴，符合 `pages/` 的慣例；
產在 `shared/`、`dialogs/` 底下時要自行把後綴刪掉（含 `templateUrl` / `styleUrl` 兩行）。
類別名也需手改成符合大小寫規則（`Petsizequery` → `PetsizeQuery`）。

完整命名規則見 `.claude/rules/naming.md`。

## 後端

Spring Boot + Java，獨立 repo，本機路徑 `../../haruhipet_erp_backend`。
API 契約見後端 repo `docs/contracts/api-conventions.md`。
