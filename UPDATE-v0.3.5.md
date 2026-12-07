# MouseTrader AI v0.3.5 — 250 代續訓

- `evolution/config.json`：`maxGenerations` 由 100 改為 250。保留 500 輪／代、25 輪／檢查點、48 小時累計運算預算及其他設定。
- `index.html`、`README.md`、`VERSION.json`：同步版本資訊；無演算法與排版變更。
- 覆蓋包刻意不包含 `brains/`、`evolution/status.json` 或工作流程，以保護線上最新權重、歷史與設定以外的檔案。將 ZIP 根層檔案覆蓋原 repo 並 commit/push 到 main；既有 evolution workflow 監聽 config.json 變更，自動觸發。若未觸發，Actions → MouseTrader Champion Evolution → Run workflow。
- 原始快照：已驗證 G100，下一代 G101，冠軍 G075-B，PF 1.23155546897146，6/7 通過。七項門檻不改，達標即停；48 小時預算先耗盡也會停。

## 驗收
- Node.js 22.16.0：40/40 原有測試通過。
- 使用附件真實 Bitstamp 資料和獨立狀態副本執行 G101 的 25 輪檢查點成功（G075-B 繼承、冠軍檔逐位元相同、歷史與 policyHash 相同）。測試產物不交付。
- 原引擎 --status：G101 可續訓、G250 可訓練、G251 停止、graduated 停止、48 小時預算耗盡停止。
- 正式 GitHub Actions 未部署與未實測；沒有改動遠端。未重新驗收完整視覺與線上外部連線，這次僅修改上限與版本文字。
