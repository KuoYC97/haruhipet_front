# 規格與決策紀錄從 Notion 移回 repo 內文件

**背景**：舊流程透過 Notion MCP 維護「決策紀錄」「規格書」兩個資料庫，串起 DBML+需求 → 提案 → 審核「已採納」→ 寫入規格頁 → `frontend-develop` subagent 讀頁產碼的完整鏈路，另有「後端待處理清單」頁面記錄後端問題。

**決策**：2026-08-25 起，規格與決策紀錄改存放於 repo 內文件——業務詞彙表在 `CONTEXT.md`，重大決策在 `docs/adr/`，新模組規格在 `docs/specs/{module}.md`（＋ `{module}.dbml`），後端待辦在 `docs/backend-todo.md`。（兩處落點後來變更，不影響本決策：規格改為每模組一個資料夾 `docs/specs/{module}/{module}.md`，寫法見 `.claude/rules/spec-format.md`；後端待辦已依 [ADR 0004](0004-cross-repo-doc-ownership.md) 搬到後端 repo。）Notion 工作區改由使用者自行手動維護個人問題/解法筆記，AI 不主動寫入。規格不再設「提案中/已採納」狀態欄位：草稿階段留在對話紀錄，經使用者明確確認後才直接寫入 repo 檔案。

**為什麼**：規格與程式碼放在同一個 repo，可用 git diff/PR 一起審查、版本history天然對應到程式碼變更，不需要額外維護外部服務的存取權限與頁面連結；使用者也希望 Notion 回歸單純的個人筆記用途，不再是 AI 協作流程的一部分。
