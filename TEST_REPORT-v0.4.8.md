# v0.4.8 GitHub 唯讀結果觀察台 — 驗收報告

## 基準與範圍
2026-12-10，使用本次附件 MouseTraderAI-main(4).zip（SHA-256 ca56945a4992d1f8238c9245250e25512218671d2029c3bac9f82c4e6767b1ce），及已成功的本機 v0.4.6 dashboard.css。讀取完整專案開發與交付規則書及 Remote Desktop Commander 終端守則。原本 v0.4.7 頁面缺少固定分頁，且載入 app.js、brain.js、decoder.js 等。先驗證舊版不符合「固定分頁、無訓練模組」斷言，才修改。沿用原 HTML 結果卡、原 CSS、歷代曲線繪圖、civilization-ui.js、learning.js、learning-chart.js、冠軍與 ACE 模組，複用本機 browser-crypto.js 和食物計分公式。原資料庫、訓練引擎、正式發布路徑不改動。所有覆蓋檔均在獨立環境測試。

## 已通過
- Windows Chrome Headless（Remote Desktop Commander，獨立暫存目錄、獨立 Chrome profile）：相同 SHA-256 的源碼，HTTP 本地靜態測試頁，僅測試接頭將相對 brains/ GET 映射至正式 raw.githubusercontent.com/levinlive1984-design/MouseTraderAI/main/；瀏覽器直接取回真實資料，非 mock response。成功核對 G147 第453輪、G142-A、七項紀錄、20位教師。無訓練大腦全域 MTBrain；所有網路方法 GET；無頁面 JS 例外。手動刷新未變版本時僅讀兩個版本標記。
- Windows Chrome：1366×630（實際扣除瀏覽器工具列後）、1366×768、1024×600、390×844（手機模擬 viewport）；六主頁及矩陣子頁根元素寬高不超過 viewport、刷新按鈕在範圍內、唯一可見主頁。截圖檢查主畫面與原本本機深色分頁風格一致。手機與長內容僅卡片內捲動。測試程式 exit 0，畫面版本為驗收前的 v0.4.7，驗收後更新標題至 v0.4.8。
- 沙箱 Chromium：管理政策阻擋 localhost 導航，改用正式 HTML／CSS／JS 直接渲染、以使用者真實附件 bytes 作為隔離 fetch fixture。四 viewport、所有分頁／矩陣、圖表高度、曲線切換、平均與範圍、鼠標圖例與滑鼠提示通過，無 JS 例外。使用者附件真實存檔可讀；初始 G147/453、G142-A、7/7 權重、20 位教師。1366×630 歷代曲線 1318×199.59 px、學習曲線 1318×140.53 px。
- 使用隔離 fixture 模擬「單獨冠軍發布」「完整停止同步」「發布檔暫時缺失」：新冠軍先更新、完整進度及圖書館保持舊資料；完整同步後進度更新；404 保留最近成功資料。測試用歷史教師及合成序號／輪次僅用於狀態轉換驗收，未寫入正式 GitHub。
- 既有 Node 回歸：learning.test.js、adaptive-confidence.test.js、observer.test.js、core.test.js 合計 17/17 pass。無修改其核心模組。舊版 observer_browser.py 等測試要求開啟訓練或即時回放，與本次明確移除的功能相衝突；未當作新版的驗收項目。未重新跑完整訓練 500 輪（引擎未修改）。

## 限制／決策
整體為部分成功：正式 GitHub Pages 尚未部署這份 ZIP，故未宣稱正式 URL 已換版；真實 GitHub 只讀已驗證，不為測試擅自上傳冠軍或存檔。新冠軍與停止的轉換使用隔離快照實測。未測手機真機與長時間背景節流。30秒自動檢查（可因瀏覽器節流/CDN延遲），並非即時訓練。未重新測真實新冠軍發布與正式 STOP 寫入，因其屬本機引擎且不在改動範圍。
