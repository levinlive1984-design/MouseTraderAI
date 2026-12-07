# v0.3.6 — G075-B / G101 復原版（2026-12-08）

- 使用使用者提供的 v0.3.5 完整 ZIP 與 G075-B JSON。兩份冠軍檔 SHA-256 完全相同：`aee6a6354b60bd02734a9ed6989561426c15c093d6f099a0c4ab77151fc3075d`。
- 保留 G000～G100 共 101 筆世代紀錄、303 筆 ABC 驗證成績、G100 挑戰者、G075-B、原始 500 輪、ACE、32,719 筆 Bitstamp 4H K 線、原訓練引擎、政策雜湊及運算歷史。
- 下一代 G101，0/500 輪；累計 34275.498 秒。原有 250 代 / 48 小時上限不變。復原版預設暫停：config 的 enabled=false，status 僅 phase 改成 paused。經確認平台許可後，才自行啟用 enabled。未修改任何遠端庫。
- MCP 選用 adapter 需傳 `repository`（owner/repo），不再使用舊帳號。引擎修復路徑改用備份或 MT_ENGINE_URL，原引擎 SHA 核對不變。market.js 原始 UPSTREAM 字串留作歷史且不再被修復工具使用，避免改變政策雜湊。
- 原版四個 GitHub workflow 全部保留，未新增排程。原 README 與版本標記更新。

## 本次實測
- Node.js 22 原有 40 項單元/回歸測試全過（包含實際歷史資料訓練、驗證、考試及 adapter 新來源測試）。
- `node tools/evolution.mjs --status` 回傳 stop（預設暫停）；ACE 校準版本吻合 G075-B；內建引擎 Git blob SHA 驗證通過。
- 隔離副本 `MT_STATE_DIR` 啟用 1 輪 checkpoint：實際從 G075-B 產生 G101 ABC，繼承 updates 各 17,170,000；完成第 1/500 輪並成功保存。測試前後正式包冠軍、歷代歷史皆未變動；正式包仍 0/500。
- Chromium 的 HTTP 直接導航被環境管理員限制；改以實際 HTML/CSS/JS 注入 Chromium，使用備份 JSON 作為 fetch fixture、記憶體作為儲存傳輸。此測試不等於正式 Pages/Actions 連線驗證。
- 正式 GitHub Pages、Actions、獨立 MCP Worker 與 Bitstamp 網路更新未驗證；不提供已上線的聲明。

- Chromium 1366×900 注入式驗收：冠軍、G101、303 筆歷史、6/7 門檻、ACE、500 輪曲線、B 解碼選取、JSON 匯出 Blob 一致、無水平溢出及 JS pageerror。截圖見 docs/screenshots。
