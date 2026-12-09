# MouseTrader AI v0.4.1 — GitHub 靜態觀察與文明存檔

這是覆蓋包，不是本機訓練版。不需要 BAT、Node.js、Token 設定介面、SSE 服務、Actions 或任何本機運算引擎。

1. 停止所有舊 Actions 執行，停用並刪除 .github/workflows/ 下 adaptive-confidence.yml、evolution.yml、pages.yml、watchdog.yml（覆蓋 ZIP 無法刪除已存在的遠端檔案）。
2. 若先前已上傳 v0.4.0 錯誤包，也移除遠端 START.bat、portable/、js/portable-ui.js 及 v0.4.0 專用 tests。若沒有上傳，無須處理這些檔案。
3. 確認遠端尚未有新版訓練進度；若已有進度，切勿覆蓋 civilization-save/，只上傳介面與版本檔。初始 civilization-save 為 G140 第75輪。
4. 解壓縮此 ZIP，將檔案覆蓋至既有 MouseTraderAI main 根目錄，不要多包一層。原本未修改的資料、引擎與圖表檔案繼續保留。
5. 若使用 Pages，Settings → Pages → Source 選 Deploy from a branch，main / (root)。頁面只顯示最後同步的已保存快照。
6. 公司、家中訓練請使用另一份 Portable 完整 ZIP，直接雙擊 index.html。

Token 只輸入本機 Portable 版。GitHub 遠端同步與完整 UI 尚未實測，詳見 TEST_REPORT-v0.4.1.md。
