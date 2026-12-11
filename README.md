# 酒精路跑日記 PWA

清楚系 · 日蕾／韓蕾風的酒吧造訪記錄 Progressive Web App。

適合 iPhone 主畫面安裝，輕盈、柔和、易用。

## 功能

- 記錄酒吧（名稱、地址、電話、營業時間）
- 標記已造訪
- 記錄飲品（名稱、風味、價格、照片）
- 回憶相簿網格呈現
- 簡易路線規劃 + 一鍵開啟 Google Maps 多點路線
- 分享到社交媒體（Web Share API）

## 設計風格

雪白、淡藍、花瓣粉為主，柔和陰影、蕾絲感邊框、大量留白，符合清楚系與日式輕盈美學。

## 技術

- 純 HTML / CSS / JS（PWA）
- 目前使用 localStorage（demo）
- 可輕鬆升級為 **Firebase**（Firestore + Storage + Auth）
- 部署於 **Vercel**
- 程式碼放 **GitHub**

## 安裝到 iPhone

1. 用 Safari 打開網站
2. 點分享 → 加入主畫面

## Firebase 整合建議

1. 建立 Firebase 專案
2. 開啟 Firestore 與 Storage
3. 將 `app.js` 中的 localStorage 換成 Firestore
4. 照片上傳改用 Storage
5. 可加入 Google 登入

## Google Maps 匯入

官方 API 無法直接讀取「已儲存地點」。建議方式：

- 用 Google Takeout 匯出 Saved Places
- 或在 App 內用 Places Autocomplete 搜尋並儲存
- 或手動貼上地址（目前已支援）

## 部署到 Vercel

```bash
# 將此資料夾推上 GitHub 後
# Vercel 選擇 Import Project → 選這個 repo 即可
```

## 未來可擴充

- Google Places API 即時搜尋
- 更智慧的路線優化（TSP / Google Route Optimization）
- 照片相機直接拍攝
- 個人化主題

---

Made with soft petals & light blue.