# 🎮 そらぽんGames

自作のミニゲームを集めて、スマホでも PC でも遊べるようにするサイトです。
GitHub Pages で公開しています。

## スマホで開く

公開用の URL をスマホのブラウザで開くだけで遊べます。

- **iPhone（Safari）:** 共有ボタン → 「ホーム画面に追加」
- **Android（Chrome）:** メニュー → 「ホーム画面に追加」

ホーム画面に追加すると、アプリのように全画面で開けます。

## ゲームごとのリンク

`https://sora738.github.io/sorapongames/#ゲームのid` でそのゲームが直接開きます。
ゲーム画面の上にあるバーには、次のボタンがあります。

- **←（広場へ）:** 一覧に戻る（スマホの「戻る」でも戻れます）
- **🔗（リンク）:** このゲームのリンクを共有する（スマホでは共有メニュー、PC ではコピー）
- **↻（やり直す）:** ゲームを最初から読み込み直す
- **☰（ほかのゲーム）:** 一覧に戻らずに別のゲームへ移る

ゲームのファイル（`games/<id>/index.html`）を直接開いた場合は、左上に「そらぽんGamesで開く」ボタンが出ます。

ゲームの中から移動させたいときは、次の関数が使えます（`common.js` を読み込んでいれば使えます）。

```js
MiniGame.goHome();             // 広場（一覧）に戻る
MiniGame.openGame("other-id"); // 別のゲームを開く
```

## 作りかけのゲーム（下書き）

作りかけのゲームは GitHub に送らないようにできます。

- フォルダ名を `_` から始める（例: `games/_my-game/`）と、`git add .` をしても GitHub に送られません
- 登録は `games/registry.js` ではなく `games/registry.local.js` に書きます。このファイルも GitHub に送られません
- PC で `index.html` を開くと、下書きは「下書き」マーク付きで一覧に出ます。公開中のサイトには出ません

完成したら、フォルダ名と id の `_` を取り、登録を `registry.js` に移して push すれば公開されます。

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
