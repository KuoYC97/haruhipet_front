# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

寵物美容店店員，在櫃台桌機上接待客人時操作：建檔會員與毛孩、排預約、開服務訂單、結帳。

## Product Purpose

自家單店的店務後台。集中管理預約、服務訂單、造型規格與價目，讓店員在客人面前完成建檔、排程與結帳，下次服務時查得到上次的造型與成交價。

## Positioning

只服務自家單店的內部工具，不對外銷售。功能與用語直接對應本店計價方式：毛質類型決定基本服務價、體型決定加價服務價、底價為建議下限。

## Operating Context

- 櫃台桌機，客人在場時操作。
- 主流程：登入 → 快速建檔 → 預約 → 開單 → 結帳。
- 預約分到店與到府；到府依距離計費。
- 紙本美容單並存，健康檢查與簽名欄不在系統內。

## Capabilities and Constraints

- Angular 19 Standalone；UI 並用 Angular Material、PrimeNG（`HaruhiPreset`，基於 Aura）、AG Grid、Tailwind 4；全域樣式 `src/app/scss/kstyle.scss`。
- 頁面固定為 query（列表）＋ edit（新增／編輯／檢視）配對；外殼為側邊選單＋分頁籤。
- 介面語言 zh-TW；英文切換未完整。
- 不支援深色模式（`darkModeSelector: false`）。
- 業務用詞以 `CONTEXT.md` 為準。

## Brand Commitments

- 名稱 HaruhiPet。
- Logo 使用 `public/icon.png`（藍底白腳掌），不另做品牌設計。

## Evidence on Hand

- 品牌素材只有 `public/icon.png`。
- 不得杜撰店家資訊、客戶評價或營運數據。

## Product Principles

1. 櫃台速度優先：客人在場，常用操作步驟要少。
2. 用語與店內一致：依 `CONTEXT.md`，不用泛稱。
3. 資訊密度優先於裝飾：列表與表單一眼掃得到重點。
4. 紀錄可回查：上次造型、上次成交價容易找到。
