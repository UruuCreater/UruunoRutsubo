# うるうのるつぼ

Uruu（`uruucreater`）が GitHub Pages で公開している自作ブラウザゲームのまとめサイトです。  
ビルド工程不要の純粋な静的サイト（HTML / CSS / Vanilla JS）で構成されています。

## 掲載ゲーム

- **ツギノマ（TuginoMA）** — https://uruucreater.github.io/TuginoMA/
- **CLOZET MAIDEN（クロゼット・メイデン）** — https://uruucreater.github.io/CLOZETMAIDEN/

## ゲームの追加方法

`js/games.js` の `window.URUU_GAMES` 配列にゲーム情報を1件追加し、画像を `assets/` に配置するだけで自動的にカードが追加されます。

## GitHub Pages への公開手順

1. GitHub で新しいリポジトリ（例：`uruu-no-rutsubo`）を作成します。
2. このフォルダをリポジトリへプッシュします。
   ```powershell
   git init
   git add .
   git commit -m "Initial commit: うるうのるつぼ"
   git branch -M main
   git remote add origin https://github.com/uruucreater/<リポジトリ名>.git
   git push -u origin main
   ```
3. GitHub リポジトリの **Settings → Pages** を開き、Source を **Deploy from a branch**、Branch を **main / (root)** に設定して保存します。
4. `https://uruucreater.github.io/<リポジトリ名>/` で公開されます。
