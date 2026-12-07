# MouseTrader AI v0.3.4 — Adaptive Confidence Engine

## 安裝
1. 解壓 MouseTraderAI v0.3.4 覆蓋包到 MouseTraderAI 儲存庫根目錄，包含隱藏的 `.github/`；提交到 main。不可用此包覆蓋其他儲存庫。
2. GitHub Actions → **MouseTrader Adaptive Confidence** → Run workflow → main（首次建議執行，尤其冠軍已更換或演化暫停）。也可在完整專案根目錄執行 `node tools/adaptive-confidence.mjs --force`，只提交 `brains/adaptive-confidence.json`。
3. 原有 MouseTrader Champion Evolution 工作流每批 checkpoint 後執行校準檢查；同一權重直接跳過，冠軍變更才重算，與冠軍/狀態一併提交。既有排程不改，手動工作流無新增 cron。正在運行的舊工作流需等下一次使用新定義；無須重啟或重置訓練。
4. 安裝 SStateMarketTerminal v2.3.1-rc.1 覆蓋包，部署 Pages。雷達直接讀取 GitHub raw sidecar，因此無須 R2，也不需修改 SState Worker。冠軍更換但 sidecar 未到達時，原方向可照常顯示，品質不顯示舊資料。

## 方法與限制
- 原始 Q 值分差保留；新的品質是 `clamp(50 + 100 * lowerR, 0, 100)`，50 表示保守估計損益平衡；70 表示 +0.2R，不是 70% 勝率。
- 訓練期 2015-01-14 至 2018-12-15（不含末日）；驗證 2018-12-15 至 2022-11-21（不含末日）。以凍結冠軍權重、空倉七項帳戶輸入全零，與雷達訊號相同。原始訊號依多空、每10分原始Q分差、日中軌狀態分群，狀態群樣本不足時退回方向+分差群；最少30筆，無跨方向借用。保守 R = 平均 R - 1.645 × 樣本標準差 / sqrt(n)，只是啟發式懲罰，並非經校準的信賴區間；PF 為 R 制總盈利/總虧損。
- 明確改用固定初始 SL/TP，最長30根4H（5天），同根先判止損、跳空按原引擎處理，計入手續費0.1%及滑價0.03%，單倉不重疊。這與雷達固定 RR 規劃一致，但不是原老鼠的動態調整/平倉績效；不改原交易模型。分組樣本也不等同每個市場時點的獨立試驗。
- 驗證組 0–49、50–69、70–100 分各至少20筆且平均 R 嚴格遞增、最高組保守 R>0 才標示第二輪排序通過。未通過只顯示灰色研究分；不提供實盤認證。第三輪未讀取、未驗證，第二輪已被原冠軍選拔使用。Bitstamp BTCUSD 歷史套用 Pionex BTC 永續也尚未做跨交易所驗證，其他交易對不顯示品質分。
- 本次實際 G075-B：408 筆校準、331 筆第二輪，其中 248 筆可評分。0–49分 148筆，平均 +0.05184R；50–69分 100筆，平均 +0.20877R；70–100分 0筆。排序驗收未通過，不能承諾分數越高實盤越好。不要為達標而調整分數。
- Sidecar 綁定模型 ID、savedAt、跨平台權重識別碼；同時紀錄完整原始冠軍 JSON SHA256 供 MCP 核對。權重識別碼非密碼學簽章。缺少／錯版資料顯示等待，不回退舊 Q 分冒充品質。

## 獨立 MouseTraderAI MCP Worker
本次附件未含該 Worker 的原始碼。`integrations/mcp/adaptive-confidence-adapter.mjs` 是已測的可重用唯讀接入模組，不是可直接覆蓋的 Worker。Worker 專案應保留相對路徑或調整 import，將模組及 `js/adaptive-confidence.js` 複製進去；在原 get_decision 取得真實 `championPack`、`decision`、`symbol`、`modelRef`、`brainSHA256` 後，呼叫：

```js
import {adaptiveQuality} from './integrations/mcp/adaptive-confidence-adapter.mjs';
const quality = await adaptiveQuality({championPack, decision, symbol, modelRef, state, brainSHA256});
return {...decision, quality};
```

`state` 可用原特徵計算所得的日中軌狀態，無此欄位則退回方向+分差群；若 MCP 內部欄位命名不同，按真實原碼接線。不要改原 score、Q 值或模型選拔。未對實際 MCP Worker 套用、部署或端對端測試。

## 不覆蓋
`brains/champion.json`、`brains/challenger.json`、`brains/original-500.json`、`evolution/status.json`、`evolution/config.json`、資料集與核心訓練引擎全部不在覆蓋包。第三輪留待獨立驗證。
