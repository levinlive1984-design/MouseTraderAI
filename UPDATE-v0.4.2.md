# v0.4.2 — 統一 brains/ 與冠軍即時發布

- 唯一遠端寫入目錄為 main/brains/。對外冠軍固定 brains/champion.json，ACE 固定 brains/adaptive-confidence.json。新冠軍驗證通過後、對應 ACE 計算完成（或明確無有效 ACE）即以單一 commit 發布；不等停止。暫停不觸發完整同步。
- 停止時提交完整斷點、ABC、圖書館、歷史、世界紀錄及 manifest。brains/checkpoint/ 下的冠軍與 ACE 是停止時的不可混用斷點快照，並非第二個公開冠軍。
- v0.4.1 的 civilization-save/ 僅作遷移讀取。先保留舊資料，第一次成功停止後確認 brains/manifest.json，再備份並自行刪除舊目錄。禁止同時使用舊版訓練。
- 防止遠端較新、另一設備有新冠軍而未完整同步、雜湊不符或分支競爭時覆蓋；失敗保留本機。
- GitHub 覆蓋 ZIP 不含任何正式大腦或斷點資料，防止上傳時把既有遠端進度倒退；本機版會安全建立新路徑。
- 原交易核心、歷史資料、500 輪及 25 輪自動存檔、HTML 啟動及分級獎勵不變。
