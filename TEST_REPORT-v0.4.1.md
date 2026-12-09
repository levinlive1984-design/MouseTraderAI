# v0.4.1 驗收紀錄（部分驗收）

- Browser SHA1/SHA256 與 Node 校驗一致，初始文明 manifest 位元相同，還原 G140 第 75 輪與 G134-A：通過。
- Browser GitHub client 模擬 API：兩台設備交接、拒絕舊存檔、HTTP 403 防護：通過。
- 使用 Node worker 相容測試環境執行實際瀏覽器 Worker 原始碼及原 BTC 歷史資料：第 76、77 輪、50 個真實 frame、暫停／恢復／停止及保存：通過。此非完整瀏覽器 UI 測試。
- 使用使用者 Windows 電腦 Chrome Headless 開啟 file:// 測試頁：secure=true、Web Locks=true、IndexedDB=true、Blob Worker 回傳 123：通過。此為平台能力測試，非完整專案 UI。
- 完整專案瀏覽器視覺比對與真實 Token 遠端同步：未驗證。內部 Chromium 的 file:// 導覽遭管理政策禁止。
- 交付存檔仍保留 G140 第 75 輪；測試資料未寫回。
- 本機 HTML 版頁面關閉後不能繼續訓練。瀏覽器清除網站資料可能清除本機斷點。Token 只在當次頁面記憶體中保存，不存入原始碼或存檔。
