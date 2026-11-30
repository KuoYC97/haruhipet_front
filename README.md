# haruhipet_front

HaruhiPet ERP（寵物美容／店務 ERP）前端，Angular Standalone 專案。

## 線上 Demo

- 網址：https://haruhipet-front.vercel.app
- 帳號：`demo`　密碼：`demo1234`（公開的示範帳號，資料皆為測試資料）

後端部署在免費方案，服務重新啟動需要數分鐘。期間登入可能失敗，請稍候再試一次。

| 美容排程（主頁） | 預約查詢 |
|---|---|
| ![美容排程：當日預約統計、日期選擇與預約列表](docs/screenshots/main.png) | ![預約查詢：預約清單表格](docs/screenshots/appointment-query.png) |

| 服務訂單 | 會員資料 |
|---|---|
| ![服務訂單：訂單資料與服務明細](docs/screenshots/svcorder.png) | ![會員資料：基本資料與毛孩清單](docs/screenshots/member.png) |

## 功能範圍

- 會員與寵物資料
- 預約
- 服務訂單與造型紀錄
- 服務價目設定：基本服務、加價服務、到府費用
- 基礎資料設定：種類／品種／毛質／體型、代碼、選單
- 管理員帳號

## 技術棧

Angular（Standalone）、Angular Material、PrimeNG、Tailwind CSS、AG Grid、Apollo Client（GraphQL 查詢）、REST（寫入）、Jest。版本以 `package.json` 為準。

## 部署架構

```
瀏覽器 ──> Vercel（前端靜態檔，/api 轉發）──> Render（Spring Boot，Docker）──> Neon（PostgreSQL）
```

瀏覽器只連同網域的 `/api`，由 Vercel 轉發到後端，因此登入 Cookie（`HttpOnly`、`SameSite=Strict`）與前端同站，後端不需要為跨站另外處理。

## 用 Docker 執行

需要先啟動後端（見後端 repo 的 `README.md`）。

```bash
docker build -t haruhipet-front .
docker run --rm -p 4200:80 haruhipet-front
```

開啟 `http://localhost:4200`。容器內的 nginx 把 `/api` 轉發到 `BACKEND_URL`。

| 情境 | 做法 |
|---|---|
| 後端在本機（預設 `http://host.docker.internal:6021`） | Docker Desktop 直接可用；Linux 在 `docker run` 加 `--add-host=host.docker.internal:host-gateway` |
| 後端在其他位置 | 加 `-e BACKEND_URL=<後端網址>`（結尾不加斜線），且該後端的 `CORS_ALLOWED_ORIGINS` 要包含瀏覽器開啟的網址 |
| 換用其他埠號 | 後端的 `CORS_ALLOWED_ORIGINS` 要包含該網址（預設只允許 `http://localhost:4200`） |

## 開發

開發規則見 `CLAUDE.md`（索引）與 `.claude/rules/`；業務詞彙見 `CONTEXT.md`。

提交到 `main` 或開 pull request 時，GitHub Actions 會執行 lint、單元測試與建置（設定見 `.github/workflows/ci.yml`）。

### 測試

單元測試用 [Jest](https://jestjs.io)（透過 `@angular-builders/jest`），不是 Karma。目前沒有 E2E 測試。

通過門檻見 `.claude/rules/testing-qa.md`。

### 產生新檔案

`ng generate component` 一律產出 `.component.ts` 後綴，符合 `pages/` 的慣例；
產在 `shared/`、`dialogs/` 底下時要自行把後綴刪掉（含 `templateUrl` / `styleUrl` 兩行）。
類別名也需手改成符合大小寫規則（`Petsizequery` → `PetsizeQuery`）。

完整命名規則見 `.claude/rules/naming.md`。

## 後端

Spring Boot + Java，獨立 repo：[KuoYC97/haruhipet_backend](https://github.com/KuoYC97/haruhipet_backend)，本機路徑 `../haruhipet_backend`。
API 契約見後端 repo `docs/contracts/api-conventions.md`。
