# AI Digital Portrait Studio

**版本：v1.60**

「電商人像攝影棚」是一套基於 React + Vite 的網頁應用，整合 Google Gemini 影像模型與 Firebase 服務，協助品牌快速生成多視角的人像商品圖。專案已開源，歡迎自行部署並依需求調整。

英語說明（English Guide）：[README.en.md](./README.en.md)

## 強化改版計畫

從 **v1.50**（原 v1.5，npm：`1.5.0`）起，每完成且通過驗收一個階段，產品版號加 **0.01**。npm 版本同步使用合法三段版號，例如 v1.51 對應 `1.51.0`。README、套件鎖與產品中繼資料同步登記。未驗證的功能不標為完成；本機候選、正式部署與真實生成分別驗收。

| 版本          | 優先工作                             | 驗收條件                                                                                                    | 狀態                                               |
| ------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| v1.51         | Gemini 相容性與金鑰安全              | 新模型與比例請求契約測試；前端不收錄部署金鑰、不自動讀取或儲存本機金鑰；回應不可信網址不觸發帶金鑰下載      | 本機完成（11 項測試通過）                          |
| v1.52         | 歷史存檔、隱私與相容性               | 僅寫設定與縮圖參照；舊紀錄能讀、立即拿到紀錄 ID；存檔失敗可見；新紀錄刪除能清理對應縮圖；不自動刪除既有資料 | 本機完成（17 項測試通過；正式 Firebase/CORS 待驗） |
| v1.53         | 逐張生成、取消與部分成功             | 預設先生成一張；保留成功結果；單張失敗可單獨重試；取消後忽略過時結果；不自動重送可能已計費的生成            | 本機完成（20 項測試通過）                          |
| v1.54         | 依賴、型別與 CI                      | 使用受支援的 Node LTS、鎖定 SDK、補齊型別及 CI 驗收；先處理可達的依賴風險，不盲目降版                       | 本機完成（Node 24 驗收；依賴弱點另列）             |
| v1.55         | 畫面與發版識別                       | 登入頁、工作區及分頁標題由套件版號產生，測試核對中英文文件及中繼資料                                        | 本機候選                                           |
| v1.56         | 補充描述的創意與潤飾                 | 固定使用者的拍攝條件，不上傳參考圖給文字模型，建議須先預覽再套用                                            | 本機候選                                           |
| v1.57         | 描述建議語言                         | 繁中介面使用臺灣繁體中文，英文介面保留英文，切換語言後不沿用舊語言的建議                                    | 本機候選                                           |
| v1.58         | 三檔影像選單                         | Lite 預覽、Nano Banana 2.1 電商主力 2K、Pro 精修；核對新模型請求與歷史還原                                  | 本機候選，真實出圖待驗                             |
| v1.59         | 影像費用估價                         | 三檔選單顯示單張影像輸出的臺幣估價與計算範圍                                                                | 本機候選                                           |
| v1.60         | API 金鑰分頁暫存                     | 預設關閉；手動勾選後可在同一分頁重整沿用，最多 8 小時，登出、換帳號或手動清除移除暫存                       | 本機驗收                                           |
| v1.61（規劃） | 品質對照、影片介面與對客戶的正式架構 | 用同素材比較預覽與高畫質、驗證正式站和回退；若由站方代付，再做後端金鑰、登入、配額與成本監控                | 尚需正式驗收與付費測試核准                         |

每一階段先跑可以在本機重現的測試、建置與靜態檢查，再登記版本與尚未驗證事項。不在 CI 內呼叫真實 Gemini；推送、部署、正式資料清理及付費驗證另行確認。

### 正式放行與回退

1. 使用隔離環境與合成照片，先驗收登入、短邊手機、金鑰不留存，以及兩個測試帳號的歷史讀取與刪除隔離。檢查 Storage 的跨來源設定，不取用既有客戶影像。
2. 取得單次付費核准後，用同一套合成參考圖比較 1K 預覽、2K Flash 與 Pro 的人物/商品一致性、文字、延遲和單張費用。影片走獨立驗收，核對確實可以從介面生成、播放及下載，不用模型規格代替實測。
3. 以固定 commit 驗證 Cloudflare Preview，再以一般訪客瀏覽器讀回正式部署。登入、生成、下載、歷史與錯誤提示都不得用假回應當正式驗收。
4. 如正式版呈現與 Preview 不符，暫停放行並回退至上一個已驗收部署。v1.52+ 新紀錄不寫舊格式；舊部署可顯示設定與佔位，不可承諾看得到新縮圖。不自動回寫或改動正式資料。

## 🌐 立即體驗 (Try it Now)

免部署，點擊下方連結填入您自己的，已正確開啟付費及授權的 Gemini API Key，即可立即體驗：

👉 <a href="https://portrait.icareu.tw/" target="_blank" rel="noopener noreferrer">https://portrait.icareu.tw/</a>

若希望自行部署，請參考下方 Cloudflare Pages 的部署指南！

### 📊 版本歷史

- **v1.60**：新增預設關閉的「在此分頁暫存金鑰」。使用者勾選後重新整理不必重輸，最長 8 小時。狀態只表示已設定，並不驗證額度或金鑰有效性。
- **v1.59**：三檔選單加註每張影像的臺幣輸出費估價，按 [Google 標準定價](https://aistudio.google.com/docs/pricing#gemini-nano-banana-2.1) 和 [央行 2026-11-27 匯率](https://www.cbc.gov.tw/tw/lp-645-1-1-60.html) 取 US$1 ≈ NT$33；不含文字、參考圖、推理與稅費。

- **v1.58**：新增 Nano Banana 2.1（明確使用 2K 與選定比例），使用 Interactions API 並關閉 Interaction 物件儲存。保留 Lite 為預設，加入 API 計費提示；未執行付費實測。

- **v1.57**：「AI 隨機提案」與「AI 潤飾原文」跟隨介面語言，繁中模式使用臺灣繁體中文，保留品牌與型號原有拼法。

- **v1.56**：拆分「AI 隨機提案」與「AI 潤飾原文」，新增建議預覽與套用。保留 Gemini 3.5 Flash-Lite，文字請求只帶表單資訊與是否有參考圖，不帶影像內容。

- **v1.55**：登入、工作區與瀏覽器分頁共用套件版號；更新中英文操作說明，並加上版號一致性測試。

- **v1.54**：升級 Node 24、Vite 7、Vitest 5，固定 Gemini SDK 2.15.0。CI 增加型別檢查與測試。依賴掃描從 22 項降到 16 項，重大項目由 2 降至 0；仍有 9 個高風險標記，包含轉遞標記，不等同正式站的可利用弱點。Firebase 不盲目降版，留待瀏覽器/伺服器使用範圍與受支援修補版確認。
- **v1.53**：預設生成全身一張，其他視角逐張加拍；失敗可只重試該張，取消則停止等待，不承諾取消計費。每張成功影像各有一筆歷史。
- **v1.52**：歷史只保存設定與縮圖參照；保留舊版讀取能力，新增待確認的刪除與存檔提示。
- **v1.51**：更新 Gemini 影像、描述及影片請求；金鑰只留於當前頁面，不追蹤模型回應網址。

- **v1.50（原版）**:
  - 修復部署後圖片生成任務失敗問題，Gemini 影像生成請求已改用目前 API 契約的 `responseFormat.image.aspectRatio`。
  - 將 Gemini 3 Pro 影像模型從舊 preview 名稱更新為正式 `gemini-3-pro-image`，並保留舊歷史紀錄模型值的相容轉換。
  - 改善 Google Gemini SDK 錯誤解析，避免正式環境只顯示「發生未知錯誤」。
- **v1.2**:
  - 導入 Gemini 2.5 Flash 生成/優化提示詞功能。
  - 新增「補充描述」專用的 AI 產生器按鈕。
- **v1.1**:
  - 導入 Gemini 3 Pro 生成預覽預設選項。
  - 新增四重視角參考圖上傳（正面/商品/姿勢/表情或視角）。
  - 將 Gemini 2.0 Flash 升級至 2.5 版本。
  - 更新環境變數與提示詞生成邏輯。
- **v1.0 (Initial Release)**:

**主要改動**：

- ✅ **全新架構整合**：將原始碼整合至 `src` 目錄，提升開發維護效率
- ✅ **效能與記憶體優化**：引入 `AbortController` 與 `Blob URL` 釋放機制，大幅減少記憶體佔用
- ✅ **功能選單優化**：優化服裝風格、背景、表情、姿勢、光線等選單內容
- ✅ **程式碼模組化**：完成 Context 解耦，提升渲染效能與可擴展性
- ✅ **自動化測試基礎**：導入 Vitest 框架與單元測試範本
- ✅ **API Key 統一管理**：使用 `ApiKeyContext` 統一管理 API Key，支援多來源輸入

## 核心功能

- **多視角影像生成**：先生成一張全身照，再按需加拍半身、特寫或自訂角度，每次生成一張。
- **可選參考素材**：支援上傳人物臉孔與商品物件，強化生成一致性。
- **歷史紀錄與還原**：每位登入使用者可保留最近 5 筆生成紀錄，一鍵載入設定。
- **圖片下載**：每張圖片提供下載按鈕，支援手機和桌面瀏覽器，使用 Firebase Storage SDK 確保穩定下載。
- **完善帳號體驗**：Firebase Authentication 提供註冊、登入、忘記密碼流程。

## 技術概覽

- React 19、TypeScript、Vite 7
- Firebase Authentication、Firestore、Storage
- Google Gemini 影像生成模型：
  - `gemini-3.1-flash-lite-image`：預設快速影像生成模型（舊版快速模型的歷史紀錄自動轉換）
  - `gemini-nano-banana-2.1`：電商主力選項，使用 2K，適合多圖參考
  - `gemini-3-pro-image`：精修備選
- 提示詞補寫使用 `gemini-3.5-flash-lite`。換模型無法解除 Google 專案的用量或月支出限制；如遇配額錯誤，請先查看 Google AI Studio 的 Usage 與 Spend。
- 短片 API 已改接 Gemini Omni 1.2 Flash；新介面與正式產片仍待驗收。Google 已停用舊 Veo 3.1 Fast Preview。
- Gemini 影像長寬比使用 `imageConfig.aspectRatio`。
- Tailwind CSS 原子化樣式（以 `className` 直接撰寫）

## 本地部署流程

1. **取得程式碼**
   ```bash
   git clone https://github.com/mkhsu2002/EC-Portrait-Studio.git
   cd EC-Portrait-Studio
   ```
2. **安裝依賴**
   ```bash
   npm install
   ```
3. **設定環境變數**（於專案根目錄建立 `.env.local`）

   ```dotenv

   # Firebase 設定（必要）
   VITE_FIREBASE_API_KEY=你的_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=你的_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET=你的_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID=你的_SENDER_ID
   VITE_FIREBASE_APP_ID=你的_APP_ID
   ```

   **📝 v1.0 更新：API Key 管理方式**

   API Key 的取得與管理已統一改為使用 `ApiKeyContext` 管理：
   - **優點**：統一管理邏輯，易於測試與擴展
   - 詳細說明請參考 [API_KEY_CONTEXT_REFACTOR.md](./API_KEY_CONTEXT_REFACTOR.md)

4. **啟動開發伺服器**
   ```bash
   npm run dev
   ```
   伺服器預設位於 `http://localhost:3000`。
5. **建置與預覽正式版**
   ```bash
   npm run build
   npm run preview
   ```

## 🚀 部署指南

### Cloudflare Pages 部署（推薦）

**優點**：

- ✅ 免費方案
- ✅ 全球 CDN，速度極快
- ✅ 自動 HTTPS
- ✅ 環境變數管理介面友善
- ✅ 自動部署（推送程式碼時）

**設定步驟**：

1. **在 Cloudflare 建立專案**
   - 前往 <a href="https://dash.cloudflare.com" target="_blank" rel="noopener noreferrer">Cloudflare Dashboard</a>
   - 選擇 **Pages** → **Create a project**
   - 選擇 **Connect to Git**
   - 連結您的 GitHub 倉庫
   - 選擇 `main` 分支

2. **設定建置設定**

   在 Cloudflare Pages 專案設定中，前往 **Builds & deployments**：
   - **Framework preset**: Vite（或留空）
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `/`（留空也可以，預設就是根目錄）
   - **Node.js version**: 24 LTS（依 `.nvmrc`）

3. **設定環境變數** ⚠️ **重要：必須手動設定**

   **Cloudflare Pages 不會自動填入環境變數**，您需要手動在 Cloudflare Dashboard 中設定。

   **設定步驟**：
   1. 前往 **Settings** → **Environment Variables**
   2. 點擊 **Add variable**（新增變數）
   3. 選擇 **Production**（生產環境）
   4. 依序新增以下變數：

   **必要變數（Firebase）**：

   ```
   VITE_FIREBASE_API_KEY = 你的_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN = xxx.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID = 你的_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET = 你的_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID = 你的_SENDER_ID
   VITE_FIREBASE_APP_ID = 你的_APP_ID
   ```

   **可選變數**：

   ```
   VITE_BASE_PATH = /（通常保持為 /）
   ```

   **⚠️ 注意事項**：
   - 變數名稱必須完全正確（必須以 `VITE_` 開頭）
   - 變數值不要包含多餘的空格或引號
   - 設定完成後需要重新部署才會生效

   **詳細設定步驟**請參考：[CLOUDFLARE_PAGES_SETUP.md](./CLOUDFLARE_PAGES_SETUP.md)

4. **分支控制**
   - **生產分支**：`main`
   - **自動部署**：已啟用 ✅
   - 每次推送程式碼到生產分支時，Cloudflare 會自動觸發建置和部署

5. **部署**
   - **自動部署**：推送程式碼到 `main` 分支，Cloudflare 會自動部署
   - **手動部署**：在 Cloudflare Dashboard → Pages → 您的專案 → **Create Deployment**

6. **查看部署狀態**
   - 前往 Cloudflare Dashboard → Pages → 您的專案
   - 點擊 **Deployments** 標籤查看部署進度和日誌
   - 部署完成後，應用會自動發布到 `https://<project-name>.pages.dev`

**⚠️ 注意事項**：

- Cloudflare Pages 會將所有環境變數暴露在前端程式碼中
- 建議使用 Cloudflare 的環境變數管理功能，而非 GitHub Secrets
- 確保 `VITE_BASE_PATH` 設為 `/`（除非使用自訂域名且設定子路徑）
- 詳細設定請參考 [CLOUDFLARE_PAGES_SETUP.md](./CLOUDFLARE_PAGES_SETUP.md)

---

### 部署檢查清單

部署前請確認：

- [ ] 所有必要的環境變數都已設定
- [ ] `.env.local` 檔案已加入 `.gitignore`（不會被提交）
- [ ] 已測試本地建置 (`npm run build`)
- [ ] 已選擇部署方式並完成設定

---

### 故障排除

#### Cloudflare Pages 部署失敗

1. **檢查建置日誌**
   - 在 Cloudflare Dashboard → Pages → 專案 → Deployments 查看日誌

2. **確認環境變數**
   - 檢查 Cloudflare Pages 專案設定中的環境變數是否正確

3. **確認建置設定**
   - Build command: `npm run build`
   - Build output directory: `dist`

---

### Firebase 設定參數說明

本專案使用 Firebase 提供以下服務：

| 服務               | 用途                               | 環境變數                                                      |
| ------------------ | ---------------------------------- | ------------------------------------------------------------- |
| **Authentication** | 使用者認證（登入、註冊、忘記密碼） | `VITE_FIREBASE_API_KEY`<br>`VITE_FIREBASE_AUTH_DOMAIN`        |
| **Firestore**      | 儲存使用者歷史紀錄、使用次數       | `VITE_FIREBASE_PROJECT_ID`                                    |
| **Storage**        | 儲存生成的圖片                     | `VITE_FIREBASE_STORAGE_BUCKET`                                |
| **App Config**     | Firebase 應用程式設定              | `VITE_FIREBASE_MESSAGING_SENDER_ID`<br>`VITE_FIREBASE_APP_ID` |

**取得 Firebase 設定參數**：

1. 前往 <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer">Firebase Console</a>
2. 選擇或建立專案
3. 前往 **專案設定**（⚙️） → **一般** 標籤
4. 滾動到 **您的應用程式** 區塊
5. 選擇 Web 應用程式（或建立新的）
6. 複製 Firebase 設定物件中的參數值

**必要參數**（6 個）：

- `VITE_FIREBASE_API_KEY` - Firebase API Key
- `VITE_FIREBASE_AUTH_DOMAIN` - 認證網域（格式：`<project-id>.firebaseapp.com`）
- `VITE_FIREBASE_PROJECT_ID` - 專案 ID
- `VITE_FIREBASE_STORAGE_BUCKET` - Storage 儲存桶（格式：`<project-id>.appspot.com`）
- `VITE_FIREBASE_MESSAGING_SENDER_ID` - 訊息發送者 ID
- `VITE_FIREBASE_APP_ID` - 應用程式 ID

**Firebase 服務設定**：

- **Authentication**：啟用 Email/Password 登入方式
- **Firestore Database**：建立資料庫（建議使用測試模式，然後設定安全規則）
- **Storage**：啟用 Storage，設定安全規則允許已認證使用者上傳/讀取

詳細設定請參考 <a href="https://firebase.google.com/docs/web/setup" target="_blank" rel="noopener noreferrer">Firebase 官方文檔</a>

---

### 詳細文檔

- [CLOUDFLARE_PAGES_SETUP.md](./CLOUDFLARE_PAGES_SETUP.md) - Cloudflare Pages 完整設定指南
- [SECURITY.md](./SECURITY.md) - 安全部署指南
- [API_KEY_CONTEXT_REFACTOR.md](./API_KEY_CONTEXT_REFACTOR.md) - API Key 統一管理說明（v1.0）

> ⚠️ **安全提醒**：不要在部署時把站方 Gemini 金鑰注入前端。自帶金鑰預設只留在本頁記憶體，使用者可選擇分頁暫存；代付版需獨立後端與配額，詳見 [SECURITY.md](./SECURITY.md)。

## 💬 技術支援與討論

如有任何問題、建議或需要技術支援，歡迎加入 FlyPig 專屬 LINE 群組：

👉 <a href="https://line.me/R/ti/g/@icareuec" target="_blank" rel="noopener noreferrer">加入 FlyPig LINE 群組</a>

我們會在這裡提供：

- 技術支援與問題解答
- 功能更新與使用教學
- 社群討論與經驗分享
- 最新功能預覽與測試

## 🔗 推薦同步參考

如果您對 AI 視覺行銷工具感興趣，歡迎同步參考以下相關專案：

- [AI-PM-Designer-Pro](https://github.com/mkhsu2002/AI-PM-Designer-Pro) - AI 視覺行銷生產力工具，基於 Google Gemini 2.5 Flash 與 Gemini 3 Pro Image，從產品圖自動生成完整行銷素材包
- [AI EC SEO Booster](https://mkhsu2002.github.io/AI-EC-SEO-Booster/) - 由AI驅動的智能電商市場分析與 SEO 內容策略生成工具，透過 Google Gemini API 提供專業的市場洞察、競爭分析、買家人物誌描繪，並自動生成 SEO 優化的內容策略與前導頁提示詞。

## ☕ 請我喝杯咖啡

如果這個專案對您有幫助，歡迎請我喝杯咖啡：

👉 <a href="https://buymeacoffee.com/mkhsu2002w" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>

您的支持是我持續開發的動力！

若需協助委外部署或客製化選項開發（例如新增場景、人物姿態)，歡迎聯絡 FlyPig AI
Email: flypig@icareu.tw / LINE ID: icareuec

## 授權條款

本專案採用 **MIT 授權**。您可以自由使用、修改與自建部署。

**Open sourced by <a href="https://flypigai.icareu.tw/" target="_blank" rel="noopener noreferrer">FlyPig AI</a>**

詳見授權全文：[LICENSE](./LICENSE)
