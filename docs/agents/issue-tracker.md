# Issue tracker: Local Markdown（僅供 `/wayfinder` 使用）

> 範圍限縮：本專案**只用這份 tracker 給 `wayfinder`** 規劃跨 session 的大範圍工程（例如新模組路線圖）。一般模組規格走 `docs/specs/{module}/{module}.md` + `{module}.dbml`（見 `.claude/rules/spec-format.md`），**不採用** `to-spec`/`triage`/`to-tickets`。

Issues 與規劃檔案存放於 `.scratch/`。

## 慣例

- 一個 effort 一個目錄：`.scratch/<effort-slug>/`
- Ticket 一個檔案一個，放在 `.scratch/<effort-slug>/issues/<NN>-<slug>.md`，從 `01` 開始編號——不要用單一合併檔案
- 對話/補充記錄附加在檔案底部的 `## Comments` 標題下

## Wayfinding operations

供 `/wayfinder` 使用。**Map** 是一個檔案，底下每個 ticket 是一個子檔案。

- **Map**：`.scratch/<effort>/map.md` —— Destination / Notes / Decisions so far / Not yet specified / Out of scope 內容
- **Child ticket**：`.scratch/<effort>/issues/NN-<slug>.md`，從 `01` 開始編號，內容為問題本身。檔案開頭 `Type:` 記錄票種（`research`/`prototype`/`grilling`/`task`）；`Status:` 記錄 `claimed`/`resolved`
- **Blocking**：檔案開頭 `Blocked by: NN, NN`，所有列出的票都 `resolved` 才算解除阻擋
- **Frontier**：掃描 `.scratch/<effort>/issues/` 裡狀態為開啟、未被阻擋、未被認領的檔案，編號小的優先
- **Claim**：動手前先把 `Status` 設成 `claimed` 並存檔
- **Resolve**：在 `## Answer` 標題下附上答案，`Status` 設成 `resolved`，並在 `map.md` 的 Decisions so far 補一行摘要＋連結
