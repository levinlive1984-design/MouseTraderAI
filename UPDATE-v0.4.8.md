# MouseTrader AI v0.4.8 — GitHub 唯讀結果觀察台

僅 GitHub Pages 版更新；本機 CD Player 不需更換。ZIP 根層直接覆蓋原倉庫同名檔案。不含 brains/、data/、evolution/、Token、工作流程或任何訓練存檔。原始引擎檔案留在倉庫但不再由本頁載入；不是另一套訓練程式。

- 六個主分頁（結果總覽、文明紀錄、歷代冠軍曲線、文明圖書館、知識驗證、歷史學習曲線），文明紀錄含食物矩陣子頁。沿用本機控制台配色、版面與既有結果繪圖函式，桌面無整頁捲軸，長表格／研究結果局部捲動。
- 不顯示 RUN、暫停、停止、即時 K 線回放、訓練競技場、研究解碼操作、Token、匯入或寫入功能。下載已發布冠軍與歷史曲線 CSV 屬唯讀功能，仍保留。
- 開啟頁面及每 30 秒使用原有 raw.githubusercontent.com/main 來源 GET manifest.json 與 published-champion.json；版本未變只讀這兩項。GitHub CDN 或瀏覽器背景分頁節流可能延遲，非即時串流。
- 新冠軍單獨發布時，驗證發布版本及冠軍／ACE Git blob SHA、權重身份，更新冠軍和對應食物；完整保存進度、世界紀錄、圖書館、歷史和知識驗證仍顯示最後已同步快照。停止上傳完整資料後才更新這些欄位。版本不一致或讀取失敗保留最近成功快照並顯示警告；不回退至舊 evolution/status.json。
- 所有正式資料留在 brains/。不得上傳本機的 token.txt。上傳後等待 GitHub Pages 部署完成，Ctrl+F5 重新載入，確認標題 v0.4.8。

詳細實測與限制見 TEST_REPORT-v0.4.8.md。
