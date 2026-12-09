# MouseTrader AI v0.4.2 驗收報告

狀態：部分驗收成功。

- Node.js 22.16.0 開發測試：`node --test tests/*.test.js tests/*.test.cjs`，48/48 通過，0 失敗。Node.js 只是測試工具，使用者雙擊 HTML 不需要安裝。
- 實際 BTC 歷史資料及瀏覽器 Worker 程式於 Node Worker 相容測試：G140 第 75 輪續跑 76、77，75 個真實回放畫面事件，暫停、恢復、停止、保存通過。未改動交付種子。
- 模擬 GitHub REST API：新冠軍和有效 ACE 同一 commit 發布、完整斷點維持不變、拒絕落後/分歧設備覆蓋、ACE 不符不發布舊分數、403 保護、v0.4.1 舊目錄遷移（包括舊公開冠軍落後於文明存檔）通過。
- 靜態檢查：新 JS 語法、HTML 相依（GitHub 覆蓋包與原 ZIP 合併）、初始 G140/75 G134-A、manifest 全部 SHA256、ACE 對應冠軍及新目錄核對通過。
- 未驗證：真實 GitHub Token 的寫入、實際 GitHub Pages 部署、本版 Chrome/Edge 全頁視覺與按鈕實機操作、長期訓練成效。GitHub 外掛讀取仍回 403，未更動遠端。模擬晉級僅為測試，不代表實際訓練已產生 G140-A。
- GitHub 覆蓋 ZIP 不包含任何實際大腦或斷點，避免覆蓋最新遠端狀態。舊目錄僅相容讀取，成功轉移後由使用者備份並手動刪除。
