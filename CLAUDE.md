# そらぽんGames（SoraponGames）

自作ミニゲームを集めた、スマホ向けのゲームサイト。

- 公開 URL: https://sora738.github.io/SoraponGames/
- リポジトリ: sora738/SoraponGames（2026-12-09 に sorapongames から改名。公開リポジトリ。GitHub Pages で main ブランチのルートから配信）
- push すると 1〜2 分でサイトに反映される

## 返事・コメント

- ユーザーへの返事は必ず日本語で書く（途中経過の説明も、最後のまとめも）
- コード内のコメントも日本語

## 構成

```
index.html             … 広場（ゲーム一覧・ゲームを iframe で開く画面）
games/registry.js      … 公開ゲームの登録リスト
games/registry.local.js… 下書きゲームの登録リスト（.gitignore 済み。PC で開いたときだけ読み込む）
games/common.js        … 共通処理（MiniGame.submit / getBest / goHome / openGame / showHomeButton）
games/common.css       … ゲーム画面の共通スタイル（スマホ対応込み）
games/_template/       … 新しいゲームのひな形
games/_<id>/           … 下書きゲーム（.gitignore 済み）
games/<id>/            … 公開ゲーム
```

- ゲームは広場の中で iframe として開く。リンクは `index.html#<id>`
- ゲームのフォルダを直接開いたときは、common.js が「そらぽんGamesで開く」ボタンを出す
- GitHub Pages はファイルを10分間ブラウザに保存させる。広場は registry.js とゲームを `?v=<時刻>` 付きで読み込んで、毎回最新の版を出している（広場の index.html 自体は最大10分古いことがある）
- 自己ベストは localStorage（キー `minigame:best:<id>`）。世界ランキングはなし（サーバーを使わない方針）
- 点数のないゲームは registry.js に `noScore: true` を書くと、カードに自己ベストを出さない

## ゲームを投稿するとき

ユーザーがゲームのファイルを渡して「投稿して」と言ったら:

1. `games/<id>/` にコピーする（id は半角英数字とハイフン）。元のファイルは変更しない
2. `<script src="../common.js"></script>` を読み込み、結果が出たら `MiniGame.submit(id, score)` で自己ベストを保存する
   - ゲームの見た目・中身は勝手に変えない。追加は最小限にする
   - プレイ中に「広場で開く」ボタンがゲームと重なるなら `MiniGame.showHomeButton(false)` で隠す
3. `games/registry.js` に登録する（アイコン画像があれば `icon` に指定）
4. スマホ幅で動作を確認してから commit・push し、Pages のビルド完了まで確認する

## ゲームは広場から切り離して作る

- ゲームは単体でも動くようにする（自己ベストの保存・長押し対策・スクロール対策もゲーム自身に入れる）
- 広場版と単体版の違いは `<script src="../common.js"></script>` の1行（とその説明コメント）だけにする
- ゲームの本体（単体版）はデスクトップに置いてあり、ユーザーはそちらを編集する
  - 勘でマークシート: `C:\Users\bb20124032\Desktop\勘でマークシート（単体版）`（`Desktop\勘でマークシート` は最初の元ファイル。触らない）
  - ぎりぎり横断歩道: `C:\Users\bb20124032\Desktop\ぎりぎり横断歩道`
  - 野口英世の愚痴ひでーよ: `C:\Users\bb20124032\Desktop\野口英世の愚痴ひでーよ（単体版）`（`Desktop\野口英世の愚痴ひでーよ.html` は最初の元ファイル。触らない）
- 「更新して」と言われたら: 単体版を `games/<id>/` に上書きコピー → common.js の1行を戻す → 動作確認 → push
- 広告や X 投稿ボタンなどゲーム内の変更も、単体版を正として作業する

## 日本語 / English

- 広場の右上で言語を選べる。選んだ言語は localStorage の `minigame:lang`（`ja` / `en`）に保存。未設定なら端末の言語（日本語以外は英語）
- 広場はゲームを開くとき `?lang=ja|en` を付ける
- すべてのゲームを英語対応にする。各ゲームは単体でも動くよう、自分で言語を決める（`?lang` → `minigame:lang` → 端末の言語 の順）
  - やり方の例はぎりぎり横断歩道・勘でマークシートの「言語」の部分: `LANG` / `T(日本語, 英語)` / HTML の `data-en="英語"`
- 新しいゲームを投稿するときに英語がなければ、英語の文言を足してよいかユーザーに聞く
- registry.js には `title_en` / `description_en` / `controls_en` / `scoreLabel_en` も書く

## スマホ対応のルール

- ページ全体が上下にスライドしない（html/body は固定、スクロールは中の要素だけ）
- 長押しで文字選択・コピーのメニューが出ない（common.js / common.css で対応済み）
- タップで操作できること。viewport の meta を消さない

## 動作確認の方法

この PC には Python・Node がない（`python` は Microsoft Store の仮のもので動かない）。
確認は Edge のヘッドレスモードで行う:

```
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu \
  --window-size=800,730 --virtual-time-budget=3000 --screenshot=<出力.png> <file:///…>
```

- Edge は横幅の最小値があるので、スマホ幅の確認は幅 390px の iframe に入れたページを撮る
- テスト用のファイルは一時フォルダに作り、終わったら消す。リポジトリにテスト用ファイルを残さない
- `--enable-logging=stderr --v=0` を付けると console.log とエラーが出力される

## git

- commit の作成者は sora738 / GitHub の noreply アドレス（このリポジトリだけの設定済み）
- 作りかけのゲームは push しない（下書きの仕組みを使う）
