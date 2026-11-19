---
name: HaruhiPet ERP
description: 寵物美容店櫃台用的店務後台
colors:
  counter-teal-deep: "#155e75"
  counter-teal-mid: "#007595"
  counter-teal: "#0891b2"
  harbor-blue: "#0369a1"
  harbor-blue-deep: "#075985"
  focus-ring: "rgba(3, 105, 161, 0.2)"
  selection-wash: "#bae6fd"
  ink: "#111827"
  ink-label: "#374151"
  ink-field: "#475569"
  ink-muted: "#64748b"
  slate-line: "#97a3b6"
  slate-mist: "#94a3b8"
  slate-rule: "#cbd5e1"
  slate-divider: "#e2e8f0"
  field-disabled: "#f1f5f9"
  canvas: "#f3f4f6"
  page: "#f9fafb"
  surface: "#ffffff"
  danger: "#ef4444"
  danger-wash: "#fef2f2"
typography:
  brand:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 900
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
  title:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  body:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  label:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  caption:
    fontFamily: "Roboto, 'Helvetica Neue', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  field: "4px"
  panel: "12px"
spacing:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
components:
  button-bar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.harbor-blue}"
    rounded: "{rounded.panel}"
    height: "36px"
    width: "110px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-field}"
    rounded: "{rounded.field}"
    height: "32px"
    padding: "0 8px"
  input-disabled:
    backgroundColor: "{colors.field-disabled}"
    textColor: "{colors.ink-muted}"
  form-panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "8px"
  sidebar:
    backgroundColor: "{colors.counter-teal-mid}"
    textColor: "{colors.surface}"
    width: "256px"
  sidebar-item:
    height: "40px"
    padding: "0 16px"
  header:
    backgroundColor: "{colors.surface}"
    height: "44px"
    padding: "0 16px"
  tab-active:
    textColor: "{colors.harbor-blue}"
    height: "40px"
---

# Design System: HaruhiPet ERP

## Overview

**Creative North Star: "The Grooming Counter"**

介面是美容店櫃台本身：工具擺在手邊、檯面乾淨、客人在場也不慢。每個畫面都是作業台，不是展示台。資訊密度高、裝飾近乎零，品牌色只出現在側欄、logo 與互動狀態。

結構固定：青色側欄抽屜收合在左，白色頁首 44px，下方一排分頁籤，內容區灰底上放白色線框面板。列表頁是工具列＋AG Grid，編輯頁是工具列＋線框表單＋明細分頁。

**Key Characteristics:**
- 青藍單一品牌色，只用在導覽與品牌位置
- 1px 灰藍線框分區，靜止時平面
- 高密度表格與標題靠右對齊的表單
- Material icon 作為唯一圖像語言

## Colors

冷調灰藍中性色打底，青藍是唯一帶情緒的顏色。

### Primary
- **Counter Teal Deep**：首頁時間框與服務標籤文字。
- **Counter Teal Mid**：側欄底色（品牌色的最大面積）、首頁預約總數、月曆與手機週列的選取日。
- **Counter Teal**：頁首 logo 腳掌圖示。
- **Harbor Blue**：互動色。工具列按鈕文字、作用中分頁籤、輸入框 focus 外框、PrimeNG 主色（`{sky.700}`）、Material 主題（由此色產生的 `_theme-colors.scss`）。
- **Harbor Blue Deep**：明細分頁（`k-tabgroup`）作用中標籤文字。
- **Focus Ring**：輸入框 focus 時外框外的 3px 光暈。
- **Selection Wash**：AG Grid 選取列底色。

### Neutral
- **Ink**：內文主色。
- **Ink Label**：表單欄位標題。
- **Ink Field**：輸入框文字。
- **Ink Muted**：圖示、停用文字、未作用分頁籤。
- **Slate Line**：表單面板、工具列按鈕、輸入框、明細分頁的外框。
- **Slate Mist**：表格框線、明細分頁頁首底色。
- **Slate Rule**：查詢表格表頭、明細分頁作用中底色。
- **Slate Divider**：分頁籤底線、編輯表格表頭。
- **Canvas**：主內容區底色。
- **Page**：登入頁與外殼底色。
- **Surface**：面板、頁首、按鈕底色。
- **Danger / Danger Wash**：必填星號、後端驗證錯誤外框／錯誤列底色。

### Named Rules
**The One Teal Rule.** 品牌情緒只由青藍系承擔，且只出現在導覽、品牌與作用中狀態；資料區保持中性。

**The Two Teals Rule.** Counter Teal 只用在品牌位置（側欄、logo、首頁排程），Harbor Blue 只用在互動狀態（按鈕、focus、選取、作用中）；不引入第三個藍。

## Typography

**Body Font:** Roboto（fallback Helvetica Neue, sans-serif）
**中文字:** 未指定，落到系統字（macOS 為蘋方）。

**Character:** 系統感的無襯線字，只靠字重區分層級，不靠字級跳躍。

### Hierarchy
- **Brand**（900, 1.25rem, 字距收緊）：頁首 HaruHi Pet 字樣。
- **Headline**（700, 1.875rem；手機 1.5rem）：頁面標題，目前只有首頁「美容排程」。
- **Title**（700, 1.125rem）：區塊標題。首頁卡片標題、彈窗標題、側欄標題。
- **Body**（400, 1rem）：側欄選單項目、確認框內文。
- **Label**（400, 0.875rem）：表單標題、表格內容、按鈕、分頁籤。作用中分頁籤加粗，不放大。
- **Caption**（400, 0.75rem）：欄位錯誤訊息、使用者選單的欄位名稱、手機週列的星期。

圖示尺寸（16／20／22／32px）不屬於字級層級。

### Named Rules
**The Weight-Not-Size Rule.** 不新增上表以外的字級；同一角色的強調與作用中狀態用字重與顏色表達。

**The No-Kicker Rule.** 不用全大寫、加寬字距的小標籤；中文欄位名稱直接用 Caption。

## Layout

- 外殼：全螢幕 flex，側欄展開 256px（`fixed` 覆蓋，附半透明遮罩），頁首 44px，分頁籤列 40px。
- 內容區：`app-layout` 分 top（工具列）／content（可捲動）／bottom，左右留 10px，區塊間距 6px。
- 工具列：按鈕橫排、間距 8px、不換行，超出時水平捲動且隱藏捲軸。
- 表單：`k-form` 內 flex wrap，每欄以百分比寬度排列，桌機欄高固定 40px、標題靠右；768px 以下改單欄、標題在上。
- 間距節奏：4／6／8／10px。

## Elevation & Depth

平面線框系統。靜止時靠 1px 灰藍線與底色層（Canvas → Surface）分層；陰影只給浮在內容上的東西。

### Shadow Vocabulary
- **Panel hairline**（`0 1px 2px 0 rgb(0 0 0 / 0.05)`）：表單面板，幾乎看不見。
- **Header**（`shadow-sm`）：頁首與內容分界。
- **Overlay**（`0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)`）：日期選擇面板。
- **Drawer**（`shadow-2xl`）：展開的側欄。

### Named Rules
**The Flat-At-Rest Rule.** 頁面內的面板、按鈕、表格不加陰影；陰影只屬於浮層（彈窗、日曆、側欄抽屜）。

## Shapes

兩階圓角：輸入類元件 4px，容器與按鈕 12px。外框一律 1px。彈窗表面 12px。

## Components

### Buttons
- **工具列按鈕**（`k-barbutton`）：白底、Harbor Blue 文字、1px Slate Line 外框、12px 圓角、高 36px、最小寬 110px，左側 16px 圖示＋文字。全系統動作按鈕都是這一款，不分主次。
- **頁首按鈕**：與頁面大標題並排時（首頁「新增預約」）高 40px，其餘同工具列按鈕。
- **登入按鈕**：登入頁唯一的動作。Harbor Blue 實心、白字、12px 圓角、高 40px、滿版寬，無陰影；全系統只有這一顆實心按鈕。
### Inputs / Fields
- **Style**：高 32px、1px Slate Line 外框、4px 圓角、左右 8px。
- **Focus**：外框轉 Harbor Blue，加 3px Focus Ring 光暈。
- **Disabled / Read-only**：Field Disabled 底、Ink Muted 字、禁止游標。
- **Error**：外框轉 Danger，欄位下方顯示後端錯誤文字；表格內錯誤列 Danger Wash 底、儲存格 inset 1px Danger 線。
- **右側按鈕區**（開窗、日期、時間）：`#f8fafc` 底、`#e2e8f0` 分隔線。

### Navigation
- **側欄**：Counter Teal Mid 底、白字白圖示，展開箭頭旋轉 180°。項目高 40px，hover 亮一階（cyan-600）；子選單疊 10% 白、比主選單亮一階，左縮 44px，hover 疊 20% 白。
- **分頁籤**：高 40px、最小寬 120px；作用中 Harbor Blue 文字＋底線、字重 800；hover 淡青藍底；關閉鈕 hover 才顯示。

### Data Grid（AG Grid Quartz）
- **查詢表格**：Slate Rule 表頭、`#f1f5f9` 斑馬列、Slate Mist 框線、Selection Wash 選取列、無 focus 陰影。
- **明細表格**：表頭 Slate Divider、斑馬列 `#f8fafc`、無外框與圓角（由外層明細分頁提供）。

### Detail Tabs（`k-tabgroup`）
- 1px Slate Line 外框、12px 圓角、Slate Mist 頁首、作用中標籤 Slate Rule 底＋Harbor Blue Deep 字、無底線、最小高 300px。

## Do's and Don'ts

### Do:
- **Do** 動作按鈕一律用 `k-barbutton`，放在工具列。
- **Do** 新面板用 1px Slate Line＋12px 圓角＋Surface 底。
- **Do** 色碼走 `kstyle.scss` 的 `--k-*` 變數或本檔 token。
- **Do** 表單欄位包在 `app-form-field` 內，維持標題靠右、欄高 40px。

### Don't:
- **Don't** 引入 Counter Teal、Harbor Blue 以外的藍色（例如 Tailwind `blue-*`、Material `azure`）。
- **Don't** 在頁面內的面板、卡片、按鈕加陰影。
- **Don't** 在作業畫面新增字級或裝飾性插圖。
- **Don't** 把青藍用在資料區背景或大面積色塊。
