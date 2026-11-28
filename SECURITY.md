# Gemini 金鑰與媒體安全

- 公開前端不得注入站方 Gemini 金鑰。不要設定 `VITE_API_KEY` 或把 `GEMINI_API_KEY` 代入瀏覽器建置。Firebase Web 設定不是 Gemini 憑證；資料隔離靠 Firebase Security Rules。
- 自帶金鑰預設只保留在當前頁面記憶體，重新整理後需重新輸入，呼叫時直接送給 Google。使用者可主動選擇瀏覽器分頁暫存（sessionStorage），同一登入帳號重整可沿用最多 8 小時。登出、切換帳號或手動清除會移除目前分頁的暫存；不寫入 Firebase、localStorage 或同步到其他裝置。同源程式可讀取暫存，瀏覽器可能還原或複製分頁，不應在共用裝置啟用。舊版存在瀏覽器的金鑰不再讀取；如仍存在，使用者可自行清除站點資料，或在 Google 管理該金鑰。新版不會自動刪除既有瀏覽器資料。
- 不讀取模型回應附帶的外部下載網址，只接受支援的內嵌媒體。請勿將金鑰、授權資訊、客戶照片或提示詞附在公開問題回報。
- 若將來由站方代付，改用受驗證的後端，金鑰放平台 Secret Manager，強制登入、限制每人用量與總預算，不在前端或日誌輸出金鑰。Firebase 可用第二代 Functions 的 `defineSecret`，不要採用已淘汰的 `functions.config()`。
