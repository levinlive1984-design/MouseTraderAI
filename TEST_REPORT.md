# MouseTrader AI v0.3.0 驗收報告

2026-12-06 · GitHub-only Champion Evolution

## 真實資料與原版完整性

- 輸入：使用者上傳 `MouseTraderAI_v0.2.3(1).zip` 與 `舊本機大腦.json`。
- `brains/original-500.json` 逐位元與原檔一致。資料 ID `862dd8af-32719`、32,719 根 4H；500 輪 ABC，4,292,500 次更新／隻。
- `js/brain.js`、`js/market.js`、`js/decoder.js`、`js/learning.js`、`js/learning-chart.js`、`js/chart.js`、兩份內建 K 線資料及 `vendor/monitor-engine.js` 保留原檔。原版 SState blob SHA `f62fe73e3ad9ab23d2224ba9dc280772147d4bf8`。
- 雲端程式實際只準備 2022-11-21 前行情；第三輪不進入選拔。第二輪回放前後對全部 ABC 權重及 RNG checkpoint 進行 SHA256 比較。

## 已實測

`node --test tests/*.test.js`: **27 passed, 0 failed**。詳細見 `docs/core-test-v030.log`。原版 R2 Worker 刪除後，舊版 R2 模擬測試故意退役並替換為無 Cloudflare 依賴測試。其他原有核心測試保留。

G000 真實 8,621 次第二輪決策（每隻）：

| 老鼠 | 報酬 | 勝率 | PF | 回撤 | 筆數 | 門檻 |
|---|---:|---:|---:|---:|---:|---:|
| A | -36.5108% | 44.0506% | 0.865423 | 46.2005% | 790 | 1/7 |
| B | +1.41236% | 41.3553% | 1.004661 | 34.3402% | 1151 | 2/7 |
| C | -36.8715% | 41.0714% | 0.842463 | 42.4957% | 616 | 1/7 |

- G000-B 初代最佳候選；未畢業，未解鎖雲端冠軍第三輪。發布包預置實際重新驗證結果，G001=0/500。首次雲端工作重新驗證 G000 的路徑已以 `GITHUB_ACTIONS=true` 模擬，未重複紀錄。
- G001 實際兩次 25 輪分段訓練 vs 連續 50 輪，ABC 權重、RNG 種子、交易摘要、學習曲線逐項精確一致。每隻完成 429,250 次更新。測試資料在隔離目錄，不寫入發布包。
- 以原始已完成 500 輪的真實大腦作為完成世代測試夾具，驗證 500 輪終點、凍結驗證、同分保留冠軍、進入下一代及預算耗盡停止。此夾具不是新生 500 輪實測成績，沒有併入正式歷史。
- 門檻單元測試涵蓋七項全過、各別不過、PF 缺失、合格候選優先、同分保留、牛熊邊界及不同種子。實際新生 500 輪及真正達標冠軍尚未產生。
- 三個 GitHub workflows YAML 解析及所有 Bash `run` 區塊 `bash -n` 通過。尚未上傳／在 GitHub 執行，因此真實權限、Pages、遠端 push、workflow dispatch、Watchdog 自動恢復未完成端到端驗收。

## Chromium 視覺及互動驗收

`python tests/evolution_browser.py /tmp/mt030-check` 通過，使用實際 HTML/CSS/JS 注入 Chromium；HTTP / localhost 直接導航為 `ERR_BLOCKED_BY_ADMINISTRATOR`，因此以真實測試快照模擬 fetch 與 IndexedDB transport。桌面 1366×900，手機 390×844；檢查主要區塊尺寸、全頁無橫向溢出，表格獨立橫向捲動。截圖已檢視。

- 初代 B 的實際 +1.41%、2/7、ABC 表格與七項門檻正確。
- 原始 500 輪、測試挑戰者 50 輪、本機曲線切換；歷史資料不混合。
- 冠軍來源自動選 B，第二輪完整解碼，重現 +1.41%，本機權重不變。
- 冠軍 JSON Blob 下載與世代／勝者／500 輪欄位驗證。
- 無 JS page errors。截圖 `docs/screenshots/evolution-*.png` 的 G001 50/500 是實際隔離測試快照，不是交付包或 GitHub 進度。手機表格可左右滑動。

## 限制與工程選擇

- 預設每 25 輪存 Git，一個 Actions 工作最多 4 個檢查點，總預算 20 代／48 小時計算時間。達標、手動暫停、預算及連線／工作異常分開顯示。不是無限制運算，也不保證達標。
- GitHub Pages 觀察快照非即時直播，讀取公開 main 分支 JSON；瀏覽器快取／平台延遲可能令更新較慢。只支援標準 github.io 專案網址作為自動 GitHub 觀察器。
- 冠軍以原生三隻大腦存檔格式保存同世代，`evolution.mouse` 為唯一當選者。失敗者最新權重會覆蓋，但 Git 歷史仍可能保留舊權重；不承諾安全刪除。
- 原本本機回放、資料更新及即時模式保留，但 Bitstamp 實際線上更新、本機原生 IndexedDB 與遠端 GitHub 部署未驗收。沒有交易金鑰或真實下單功能。
- 第二輪反覆選拔可過擬合，第三輪仍是獨立檢驗區。所有歷史績效為模擬，非真實成交或未來保證。
