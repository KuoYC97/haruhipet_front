# Domain Docs

Engineering skill 在探索這個 repo 時，如何讀取業務文件。

## 探索前先讀

- 根目錄的 **`CONTEXT.md`**——業務詞彙表，只放詞彙定義，不放實作細節。
- **`docs/adr/`**——與正在動的區塊相關的決策紀錄要先讀。

若檔案不存在，靜默略過，不必特別提示、也不用主動建議先建立。`domain-modeling` skill（透過 `grill-with-docs` 或平時開發中觸發）會在詞彙/決策真的定案時才建立。

## 檔案結構

單一 context（本專案屬此類）：

```
haruhipet_angular/
├── CONTEXT.md
├── docs/adr/
│   └── 0001-drop-notion-for-specs.md
└── src/
```

## 使用詞彙表的用語

輸出內容（規格文件標題、重構提案、測試名稱）提到業務概念時，用 `CONTEXT.md` 定義的詞彙，不要漂移成詞彙表明確標註要避免的同義詞。

若需要的概念還沒收進詞彙表：要嘛是自創了專案沒在用的語言（該重新考慮用詞），要嘛是真的有詞彙缺口（記下來，之後用 `domain-modeling` 補齊）。

## 發現與 ADR 衝突要講出來

輸出內容如果跟既有 ADR 矛盾，直接講清楚，不要悄悄蓋過去。
