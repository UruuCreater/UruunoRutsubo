# うるうのるつぼ（URUU GAME COLLECTION）

Uruu（`@uruucreater`）が制作・公開している自作ブラウザゲームのまとめサイトです。  
レトロゲームのゲームセレクト画面をイメージした UI で、PC・スマートフォンのブラウザから各タイトルをすぐにプレイできます。

> **公開URL**: https://uruucreater.github.io/UruunoRutsubo/

---

## 掲載タイトル

| No. | タイトル | バージョン | ジャンル | プレイURL |
| :-: | :--- | :---: | :--- | :--- |
| 01 | **ツギノマ（TuginoMA）** | `v1.0.0` | 和モダン・ジグソーパズル | https://uruucreater.github.io/TuginoMA/ |
| 02 | **CLOZET MAIDEN（クロゼット・メイデン）** | `β版v0.1.0` | 2Dローグライク・サバイバー / ハクスラ＆着せ替え | https://uruucreater.github.io/CLOZETMAIDEN/ |

---

## 主な機能

- **レトロゲーム風セレクト UI**: ドット絵るつぼエンブレム、ピクセル枠、星空背景、ブラウン管風 CRT スキャンライン（ON/OFF 切替対応）
- **8-bit チップチューン BGM & 効果音**: Web Audio API による完全コード生成（外部音声ファイル不要）。`BGM` / `SFX` を個別に ON/OFF でき、別タブでゲームを開いた際は自動で BGM を一時停止・復帰します
- **キーボード操作対応**: アーケード筐体のようにキーボードのみでの選択・起動に対応
- **レスポンシブ & PWA対応**: PC / スマートフォン両対応。ホーム画面やデスクトップへアプリとしてインストールして起動できます
- **ビルド不要構成**: 純粋な静的ファイルのみで GitHub Pages にそのまま配置可能

---

## アプリとしてインストールする（PWA）

公開 URL をブラウザで開いたあと、以下の手順でホーム画面・デスクトップへインストールできます。

- **PC（Chrome / Edge）**: 上部バーの `＋ INSTALL` ボタン、またはアドレスバー右端のインストールアイコンをクリック
- **Android（Chrome）**: 上部バーの `＋ INSTALL` ボタン、またはメニュー（`⋮`）→「アプリをインストール」
- **iPhone / iPad（Safari）**: 共有ボタン →「ホーム画面に追加」

---

## キーボード操作（PC）

| キー | 動作 |
| :--- | :--- |
| `←` / `→`（または `A` / `D`） | ゲームカードの選択切替 |
| `Enter` | 選択中のゲームを新しいタブで開く |
| `B` | BGM の ON / OFF 切替 |
| `M` | 効果音（SFX）の ON / OFF 切替 |
| `C` | CRT スキャンラインの ON / OFF 切替 |

---

## ファイル構成

```text
UruunoRutsubo/
├── index.html          # サイト本体
├── manifest.json       # PWA マニフェスト
├── sw.js               # Service Worker（オフラインキャッシュ）
├── css/
│   └── style.css       # レトロゲーム風スタイル・レスポンシブ対応
├── js/
│   ├── games.js        # 掲載ゲーム一覧データ
│   └── app.js          # カード生成・キーボード操作・8-bit BGM/SFX・PWA制御
├── assets/             # 各タイトルのキービジュアル・ロゴ・PWAアイコン
├── .nojekyll           # GitHub Pages 用設定
└── README.md
```

---

## 新しいゲームの追加方法

1. キービジュアル画像を `assets/` に配置します。
2. `js/games.js` の `window.URUU_GAMES` 配列にオブジェクトを 1 件追加すると、ゲームカードとゲーム件数表示が自動的に更新されます。

---

## 技術スタック

- Vanilla HTML5 / CSS3 / JavaScript（Canvas 2D API / Web Audio API / Service Worker）
- 外部フレームワーク・ビルドツール不使用

---

## クレジット

- **Created by**: [Uruu (@uruucreater)](https://github.com/uruucreater)
- **Built with**: Gemini
