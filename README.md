# 工作助手

給家人用的 iPhone 網頁 App（PWA）：

- **庫存盤點**：零件、發電機、電瓶數量加減，分類與標籤篩選，自動分類，家人共用（Firebase）。
- **路線規劃**：輸入當天目的地或完整地址，排出最順路的順序，一鍵開 Google／Apple 地圖導航。

使用方式：在 iPhone 的 Safari 打開網址 → 分享 → 加入主畫面。

## 檔案
- `index.html`、`sw.js`、`manifest.webmanifest`、`icons/`：網站本體（由 `src/build.py` 產生）
- `config.js`：Firebase 與 Google 地圖金鑰設定
- `firestore.rules`：Firebase 資料庫規則
- `src/`：原始檔。修改 `src/庫存盤點.html` 後，在 `src/` 執行 `python3 build.py ..` 重新產生網站。
