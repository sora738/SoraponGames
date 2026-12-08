# 🎮 ミニゲーム広場

自作のミニゲームを集めて、スマホでも PC でも遊べるようにするサイトです。
GitHub Pages で公開しています。

## スマホで開く

公開用の URL をスマホのブラウザで開くだけで遊べます。

- **iPhone（Safari）:** 共有ボタン → 「ホーム画面に追加」
- **Android（Chrome）:** メニュー → 「ホーム画面に追加」

ホーム画面に追加すると、アプリのように全画面で開けます。

## ゲームを投稿する

1. `games/_template` フォルダを丸ごとコピーして、フォルダ名をゲームの id にします（例: `games/my-game`）
   - id には半角英数字とハイフンを使います
2. `games/my-game/index.html` にゲームを作ります
   - 画像や音などのファイルも、同じフォルダに入れて大丈夫です
   - ゲームが終わったら `MiniGame.submit("my-game", score)` で記録を保存します（任意）
3. `games/registry.js` の `GAMES` にゲームの情報を追加します（書き方はファイル内に例があります）
4. PC で `index.html` を開いて、動くか確認します
5. GitHub に送ると、1〜2分でサイトに反映されます
   ```
   git add .
   git commit -m "〇〇を追加"
   git push
   ```

Claude Code に「このゲームを投稿して」と頼むこともできます。

### スマホ向けのゲームを作るときのコツ

- キーボードがないので、タップ・スワイプで操作できるようにする
- `_template` の `<meta name="viewport" ...>` は消さない（勝手に拡大されるのを防ぐため）
- 画面サイズはさまざまなので、canvas の大きさは `max-width: 100%` で縮むようにしてある（`common.css`）
- `common.css` で、ダブルタップによる拡大と、引っ張って更新する動作を止めてある

## 構成

```
index.html             … プラットフォーム（ゲーム一覧・ゲームを開く画面）
manifest.webmanifest   … ホーム画面に追加するための設定
icon.svg               … アプリのアイコン
games/registry.js      … ゲームの登録リスト
games/common.js        … 記録の保存などの共通処理
games/common.css       … ゲーム画面の共通スタイル（スマホ対応込み）
games/_template/       … 新しいゲームのひな形
games/<id>/index.html  … 各ゲーム
```
