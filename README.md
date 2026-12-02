# 美國搖滾歌詞標注工作台

CUS6043 H 組的課程專題工具，收錄 200 首正式樣本和 1 首額外試標曲。五位組員各有 5 首共同試標、40 首正式主標與 8 首獨立複核。正式主標需選擇一個主標籤，並用一句中文指出支持判斷的歌詞細節。按標籤可展開選填的社會線索。

## 在本機開啟

解壓後用瀏覽器開啟根目錄的 `index.html`。輸入中文全名後選擇自己的任務。詞作已配有逐塊對照的繁體中文機器初譯，可切換中英對照、只看英文或只看中文。判斷與引用請對照英文原詞。介面和資料都已一併附上，無須安裝套件或執行建置。

標注草稿存於當前瀏覽器。切換裝置、從原網址改用 GitHub Pages，或準備交件時，先按「匯出我的結果」下載 JSON，再從新入口「匯入我的備份」。標注檔請直接交給組長。

## 組長匯總

在瀏覽器開啟 `leader/index.html`。選取五人匯出的 JSON，對照表中進度，再按「下載 Colab 用標注表」取得 Excel。試標共識與複核終判可在 Excel 的相應工作表填寫。

## 部署到 GitHub Pages

1. 建立 GitHub 儲存庫，將本資料夾內的檔案放到 `main` 分支根目錄，讓 `index.html` 位於儲存庫最外層。
2. 在 **Settings → Pages** 的 **Source** 選 **Deploy from a branch**，再選 **main → /(root)** 並儲存。
3. 發佈完成後，使用 Pages 顯示的網址。組長頁可在該網址後加上 `/leader/`。

[GitHub Pages 發佈來源說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

專案含五位組員姓名及課程用歌詞與譯文。一般公開的 Pages 網站會一併公開這些內容。姓名用於載入分配的曲目。

## 專案結構

- `index.html` 是組員入口，`leader/index.html` 提供組長收件與 Excel 匯總。
- `assets/app.js` 和 `assets/theme.css` 是介面邏輯與樣式。
- `assets/data/project.js` 包含曲目任務分配及標注規則。組員姓名在 `assets/app.js` 的 `people` 與 `aliases`。
- `assets/data/lyrics.js` 包含中英對照，`assets/data/leader-template.js` 內含空白 Excel 模板。
- `assets/vendor/` 包含 JSZip 3.10.1 及相關授權。
