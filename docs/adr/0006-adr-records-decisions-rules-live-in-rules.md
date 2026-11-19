# ADR 只記決策，規則全文落在 `.claude/rules/`，進度落在 todo

**背景**：2026-09-11 盤點命名規則寫在哪，發現 repo 內兩份 ADR 兩套做法。

- [ADR 0005](0005-dbml-authority-in-module-slice.md)（DBML 權威）末段「落點」明寫規則全文與歸屬對照表在 `.claude/rules/spec-format.md`，ADR 本體只有背景／決定／為什麼／代價。
- [ADR 0003](0003-naming-convention.md)（命名統一）相反：轉寫對照表、FK 命名規則直接長在 ADR 內文，並被 6 處指標（`schema.dbml`、4 份 spec 檔頭、`spec-format.md`、`frontend-develop.md`）當成查表權威引用。

0003 因此混了三種性質：**紀錄**（`basic/list` 404 事件、理由、代價）、**規則**（轉寫表，新增層級就要改）、**狀態**（遷移進度、`extra`→`extrasvc` 尚未完成）。

本專案的 ADR 由 `domain-modeling` skill 產出，該 skill 對 ADR 的定位是「**記錄做了一個決定、以及為什麼**」，模板短到 1–3 句話即可成立，`Status`／`Considered Options`／`Consequences` 全是選用；建立門檻是三條件全中（難以回頭、後人會問為什麼、真的有被否決的替代方案）。也就是說 ADR 是**解釋性**文件，不是**規範性**文件。轉寫對照表這種每次寫程式都要查、且會隨新層級增修的內容，不符合這個用途——它不解釋任何取捨，只規定怎麼做。

（該 skill 明文允許編輯既有 ADR〔description 寫 "recording or **editing** an ADR"〕，`superseded by` 只是選用的 Status 值。因此本決定的理由**不是**「ADR 不可變」，而是「ADR 的用途是解釋決策，不是承載規則」。）

**決定**：三種性質各有固定落點，通則如下。

| 性質 | 落點 | 讀者何時讀它 |
|---|---|---|
| 決策、當時的脈絡與理由、代價 | `docs/adr/` | 想推翻或質疑某個決定時（可修訂，但只補正決策敘述本身） |
| 規則全文、對照表、查表用清單 | `.claude/rules/*.md` | 每次寫程式當下（隨時更新，不留歷史） |
| 進度、未完成事項、既有技術債現況 | `docs/frontend-todo.md`（後端範疇則為後端 repo `docs/backend-todo.md`） | 處理完即刪除該列 |

判準沿用 [ADR 0005](0005-dbml-authority-in-module-slice.md) 決定二那把刀——**誰必須遵守、他在什麼時機讀它**：寫程式當下要查的是規則（rules）；想推翻某個決定時才回頭讀理由（adr）；想知道還有什麼沒做則看 todo。三種讀者、三種時機，就是三份文件。

**第一個適用案例**：命名規則。規則全文抽出至 `.claude/rules/naming.md`（含原本散在 `architecture.md` §命名慣例／§Selector 前綴與 `coding-standards.md` 的 Entity 字尾條），ADR 0003 瘦身為純紀錄，`extra`→`extrasvc` 未完成項移入 `docs/frontend-todo.md`。同時修正 `coding-standards.md` 一個與程式碼矛盾的範例（`BasicSvcEntity` → `BasicsvcEntity`，2026-09-03 已隨 ADR 0003 正名，規則檔漏改）。

**補充 [ADR 0004](0004-cross-repo-doc-ownership.md) 的歸屬表**（該表僅列 `docs/` 下的文件，未涵蓋 `.claude/rules/`）：

| 文件 | 歸屬 | 維護者是誰 |
|---|---|---|
| `.claude/rules/naming.md` | **留前端** | 前端（跨層命名的規則在此），後端唯讀遵守——取代原本表中 `docs/adr/0003` 的那一列 |

`.claude/rules/` 納入版控（`git ls-files` 可驗），跨 repo 唯讀成本與 `docs/` 相同；`docs/specs/*/*.md` 檔頭指向 `.claude/rules/spec-format.md` 已是既有先例。ADR 0004「文件靠近維護者」的判準不受影響——維護者仍是前端，只是 repo 內位置改變。後端 repo 有 4 處引用舊路徑（`backend-todo.md` ×2、`docs/contracts/api-conventions.md`、`CLAUDE.md`），已登記一列進後端 `docs/backend-todo.md`，由後端 session 更新。

**為什麼不反過來——把 `spec-format.md` 併回 ADR 0005**：規則的讀取頻率是「每次任務」，決策紀錄是「想推翻它時」；把前者塞進後者，等於每次查表都要在歷史敘事裡篩選，而 ADR 也會被稀釋成規則庫、失去 `domain-modeling` skill 給它的那個窄用途。且 `.claude/rules/` 是 agent 每次任務實際載入的目錄，規則放這裡才在讀取路徑上。

**代價，都接受**：

- 一個主題最多散在三個檔案，要理解「為什麼是這條規則」得多跳一次。換來的是查規則時不必在歷史敘事裡篩選，而 ADR 維持在「一個決定 ＋ 為什麼」的可讀長度。
- 舊 ADR 內文的規則段被移走後，外部（含另一個 repo）既有連結會指到瘦身版。緩解方式是瘦身版檔頭必須留指標，不做無聲搬移。
