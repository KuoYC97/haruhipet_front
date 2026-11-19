# 全鏈路命名統一：概念名 `{名稱}` 各層轉寫，底線代表子表

> **規則全文見 `.claude/rules/naming.md`**。本檔只記當初的決策脈絡與理由，不是查表用的規則檔——規則段已於 2026-09-11 抽出，依據見 [ADR 0006](0006-adr-records-decisions-rules-live-in-rules.md)。

**背景**：同一個業務模組在 7 個位置各有一個名字。以基本服務定價為例：DB 表 `basic_service`、後端 package `service.basicservice`、後端 `@RequestMapping("/basicsvc")`、前端路由 `basic`、前端目錄 `basicsvcquery`、前端型別 `BasicSvcEntity`、前端 model `basicsvc.model.ts`——5 種寫法。

這不只是可讀性問題。`QuerySuper.basePath` 直接從瀏覽器 URL 切出模組名（`query-super.ts:61`：`this.router.url.split('?')[0].split('/')[1]`），所以**前端路由名與後端 `@RequestMapping` 名是硬性契約**。2026-09-03 實測：`basic/list` → 404、`basicsvc/list` → 200，基本服務定價模組的所有 API 呼叫從一開始就是壞的，原因就是這兩個名字對不起來。

**決定**：每個業務模組有唯一的概念名 `{名稱}`（全小寫、無底線、無連字號），各層照固定規則轉寫；禁止同義詞替換（`svc` vs `service`）與截斷（`basic` vs `basicsvc`）。**表名**的底線只代表從屬關係（底線前是主表），因此獨立模組一律無底線。FK 欄位預設 `{被參照表}uid`，同表被同表多次參照時改用角色名。轉寫對照表與各層細則見 `.claude/rules/naming.md`。

**適用範圍**：全面適用，**既有 6 個模組已於 2026-09-03 一次搬遷完成**。原本規劃「不追溯」，同日改為一次做完——當時只有 6 個模組是成本最低的時機，接下來要上 6 個新模組，屆時成本翻倍，而且新舊兩套結構並存會讓新模組失去明確範本。

當次完成的項目：`pages/` 12 個平鋪資料夾改為 6 個模組資料夾各含 `query`/`edit`；型別 `BasicSvcEntity`→`BasicsvcEntity`、`ExtraSvcEntity`→`ExtrasvcEntity`、`EmrMemberEntity`→`MemberEmrEntity`；元件類別與 FormGroup 函式同步；`basicsvc` 路由 404 修復。唯一未完成的是前端路由 `extra`→`extrasvc`（需與後端同步部署），進度追蹤在 `docs/frontend-todo.md`。

**為什麼**：

全鏈路同名讓「搜尋一個字串就找到這個模組的所有檔案」成立；名字一旦分歧，跨層追一個 bug 就要在腦中換算四次，而路由與 `@RequestMapping` 這一層的分歧會直接讓 API 404。

底線帶語意（子表記號）比當作單純分詞符資訊量更高，看到 `basicsvc_price` 不必查就知道它掛在誰底下。

代價有兩個，都接受：DB 表名放棄 snake_case 分詞（`basicsvc` 而非 `basic_service`），可讀性略降；多字模組的型別名會變成 `BasicsvcEntity` 這種不自然的大小寫。換來的是跨層零換算與底線的語意。

目錄改成 `pages/{名稱}/{頁面}/` 而非既有的平鋪 `pages/{名稱}{頁面}/`，是因為模組頁面不一定只有 query + edit——預約管理已規劃「月曆視圖」。平鋪結構會讓同一模組的第三種頁面跟前兩種平行躺著，看不出關聯。檔名仍帶模組名（`basicsvcquery.component.ts` 而非 `query.component.ts`），因為目錄結構服務「找檔案」、檔名服務「已開啟的分頁」，後者需要在多個模組同時開啟時能一眼分辨。
