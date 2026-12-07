# MouseTrader AI v0.3.6 — Champion Evolution

Bitstamp BTCUSD 4H · 純 JavaScript · GitHub Pages + Actions · 無 Cloudflare / R2 / Render / LLM。

## 備份復原版（G075-B / G101）

本版保留 G000～G100 的已驗證歷史、G075-B 冠軍、G100 挑戰者、原始大腦、ACE 校準與全部既有行情資料。下一代為 G101，0/500 輪，累計運算 34275.498 秒；不重新初始化、不重算過往世代。復原版預設暫停（`enabled: false`），避免上傳時自動消耗運算資源。若原帳號遭平台停權，請先依平台規則處理帳號狀態並確認可使用新部署；本包不會建立帳號或遠端倉庫。

## 第一次上傳 GitHub（不必本機常開）

1. 建立 **Public** repository，建議名稱 `MouseTraderAI`，預設分支 `main`。請確認你接受原始大腦與冠軍權重公開（任何人可下載）。本專案只允許公開庫啟動訓練工作，避免意外使用私人庫付費額度。
2. 解壓後將 `MouseTraderAI` **資料夾內所有檔案**上傳到 repository 根目錄，務必包含隱藏的 `.github/workflows/`。不要多包一層 `MouseTraderAI/`。建議 GitHub Desktop 或 git CLI；網頁上傳請檢查四個 workflow 確實存在。
3. Settings → Actions → General：允許 GitHub Actions（包含官方 actions），若組織政策允許，Workflow permissions 設定 Read and write permissions。程式使用內建 `GITHUB_TOKEN`；不需要新增 PAT 或 Secrets。`main` 需允許工作流程的正常 Git push，若有分支保護請依自身安全政策調整，勿使用強制覆寫。
4. Settings → Pages → Build and deployment → Source：選 **GitHub Actions**。若首次推送時 Pages 尚未設定，在 Actions → MouseTrader Observer Pages → Run workflow → main 執行一次。
5. 本版預設暫停。確認平台許可、配額及部署後，將 `evolution/config.json` 的 `enabled` 改成 `true` 並 commit，才會從 G101 開始；若沒有啟動，再手動 Run workflow 一次。勿重複點擊。
6. 打開 Pages 網址（例如 `https://你的帳號.github.io/MouseTraderAI/`），每天查看冠軍、門檻、歷代成績與曲線。預設每 15 秒讀取 `main` 分支的已保存 JSON；Actions 狀態最多每 120 秒查詢一次。使用標準 github.io 專案網址，勿使用自訂網域／其他分支作為雲端觀察器。

## 運行機制

- G000 為使用者提供的原始 500 輪存檔 `brains/original-500.json`（原始位元完全保留）。此復原包已保存完整雲端初代驗證及後續 G001～G100 歷史，不會重新執行初代驗證。
- G001～G020 是舊版的 ABC 隨機起始實驗，已完整保留歷史；**G021 起由現任冠軍已學習權重衍生 ABC 子代**，各用獨立且可重現的變異（權重群組 RMS 的 1%、3.5%、8%），第一輪牛熊各訓練 **500** 輪，25 輪保存一次。ABC 的輸入維度是 114 / 125 / 138，繼承時必須依特徵位置對齊共同欄位，不能直接複製不同尺寸的矩陣；新增特徵權重起始為零再變異，保留各組原本的輸入架構。每 25 輪寫入 Git；每個工作最多四個檢查點（或 20 分鐘後不再啟動新檢查點），再觸發下一個工作。每輪 8,585 次學習更新，三隻各有獨立權重。沿用 v0.2.3 原模型、成本及指標。
- 第二輪牛熊完整回放：關閉探索、凍結權重，比較淨報酬、勝率、PF、最大回撤、筆數、牛市及熊市淨盈利（以進場 UTC 時間 2021-11-08 分界；跨期交易以進場歸類）。初始資金 10,000 USD，名義部位 25%，單邊手續費 0.10%、滑價 0.03%。早期空單是假想交易；未計融券／永續資金費率。
- **跨代繼承**：G021 起每代 A/B/C 均從現任冠軍指定的單一老鼠權重衍生；保留父代累計 `updates`（非新生零權重），獨立變異後才進入原版訓練引擎。`evolution.inheritance` 記錄親代 ID、權重雜湊、三種輸入維度、變異率及子代起始雜湊；斷點續跑使用原始累計更新次數核對。沒有冠軍或資料完整性不符時拒絕開始，絕不自行重新隨機初始化。
- 冠軍選拔排序：通過門檻數 → PF → 淨報酬 → 較低最大回撤；完全相同則保留原冠軍。7 項全過必然優於未達標者。每一代全部 ABC 完成驗證後比較，勝者替換 `champion.json`，失敗者覆蓋 `challenger.json`。原始大腦保留。冠軍 JSON 仍以同世代 ABC 存檔格式保存，`evolution.mouse` 及 `evolution.winner` 指明唯一勝者，方便原版相容匯入和獨立解碼。
- 冠軍畢業：第二輪淨報酬 ≥50%、勝率 ≥45%、PF ≥1.50、最大回撤 ≤20%、交易 ≥300 筆、牛市淨盈利 >0、熊市淨盈利 >0。全部通過就凍結冠軍並停止新訓練工作，`phase=graduated`。
- 第三輪資料不傳入雲端特徵運算或選拔。第二輪反覆選拔不等於獨立測試，可能過擬合；畢業後才建議進行原本第三輪盲測，再觀察即時 BTC 紙上交易。任何回測都不保證未來獲利。

## 運算預算、暫停與續跑

`evolution/config.json` 復原版預設 `enabled: false`、`roundsPerGeneration: 500`、`roundsPerCheckpoint: 25`、`maxGenerations: 250`、`maxComputeHours: 48`。運算小時為腳本測得的累計時間，不含 runner 排隊、checkout 等額外開銷，單次工作上限 55 分鐘，腳本每一輪完成後檢查時間。正常保存後自我 dispatch，Watchdog 每小時確認是否中斷，若最近三次都失敗／取消則不再自動派發，須人工檢查。GitHub 排程可能延遲、停止或受平台政策／配額限制，並非永不中斷的程序。不得無限占用免費 runner。

- 暫停：把 `enabled` 改成 `false` 並 commit，已開始的工作可能完成目前檢查點；若 commit 發生於工作途中，Git 正常拒絕非 fast-forward push，不會覆蓋新設定。不要 force push。看 Actions 的運行狀態。
- 續跑：`enabled: true` 並 commit，或手動 Run workflow。暫停／預算到期／失敗與畢業分別顯示。
- 預算耗盡後，如符合 GitHub 使用政策並願意繼續，明確提高 `maxGenerations` 或 `maxComputeHours`，再 commit。達標不會被此設定重新啟動。若要全新研究，另建獨立庫或備份並移除演進產物；請勿混合不同模型／資料／種子的歷史。
- 公開庫的 Git commit 歷史可能仍保存曾被覆蓋的權重；覆蓋僅指目前檔案，不是歷史安全刪除。

## 觀察與本機研究

頂部雲端冠軍區顯示已保存狀態、七項門檻、所有世代候選及冠軍報酬/PF 進化曲線。下方原 K 線、ABC 學習曲線、解碼器及本機回放完整保留。曲線可選本機、原始 G000、現任冠軍、當前挑戰者及已完成世代。失敗者只保留學習歷史與績效，不保留目前可解碼權重。選擇雲端大腦解碼是凍結副本，不影響 GitHub 或本機訓練。冠軍下載使用已保存 JSON；匯入原本本機實驗（請先匯出備份）。畢業冠軍可直接開啟第三輪；尚未達標者不以雲端結果解鎖第三輪。

本機解壓雙擊 `index.html` 仍可使用原功能；瀏覽器 `file://` 可能禁止 fetch 本機 JSON，因此雲端觀察面板請以 Pages 或本機 HTTP server 開啟。手動匯入 `brains/original-500.json` 或 `brains/champion.json` 可離線研究。即時資料更新依 Bitstamp API 與瀏覽器網路權限，並非真實下單。

## 驗證與維護

- `node --test tests/*.test.js` 核心回歸測試（Node.js 22）。
- `node tools/evolution.mjs`：本機執行一個雲端工作等價的檢查點。會修改目前資料夾的雲端狀態，請在測試副本執行。
- `node tools/evolution.mjs --status`：輸出 `continue` 或 `stop`，不訓練。
- `python tests/evolution_browser.py`：Chromium 實際 HTML/CSS/JS 注入式驗收；可選參數指向測試快照目錄。測試需 Python Playwright + Chromium。
- 參見 `UPDATE-v0.3.6.md` 及原版 `TEST_REPORT.md`。

## MCP / 外部整合遷移

獨立 MCP Worker 不在備份內，需在其本身設定新的 `owner/repo` 來源。此包的選用 `adaptiveQuality` adapter 現在要求 `repository: "你的帳號/MouseTraderAI"`，未設定時不回傳分數。Pages 觀察器依目前 github.io 網址自動識別 repo。內建 SState 引擎保留原 Git blob SHA；若未來需修復引擎，從備份恢復或使用 `MT_ENGINE_URL` 指向完全相同的引擎（SHA 驗證不變）。
