// ゲームの登録リスト。ゲームを投稿するときはここに項目を追加します。
//
// 例:
//   {
//     id: "my-game",                     // フォルダ名と同じにする（半角英数字とハイフン）
//     title: "マイゲーム",
//     title_en: "My Game",               // 英語の名前（English を選んだときに表示）
//     emoji: "🎯",                        // カードに表示するアイコン（icon がないとき）
//     icon: "games/my-game/icon.png",     // アイコン画像（任意。あれば emoji より優先）
//     description: "ゲームの説明文",
//     description_en: "Game description", // 英語の説明文
//     controls: "タップ",                  // 操作方法
//     controls_en: "Tap",
//     path: "games/my-game/index.html",
//     color: "#3b82f6",                   // カードのテーマ色
//     scoreLabel: "ハイスコア",
//     scoreLabel_en: "High score",
//     lowerIsBetter: false,               // 手数・タイムなど小さいほど良いなら true
//     noScore: false,                     // 点数のないゲームなら true（カードに自己ベストを出さない）
//   },
//
// _en の項目がないときは、English でも日本語のまま表示されます。
// 上に追加したものほど一覧の上に表示されます。

window.GAMES = [
  {
    id: "noguchi-guchi",
    title: "野口英世の愚痴ひでーよ",
    title_en: "Hideyo Noguchi Is Fed Up",
    emoji: "💴",
    icon: "games/noguchi-guchi/icon-192.png",
    description: "千円札の人をタップすると、日頃の不満をぶちまける。愚痴は全部で1000種類。",
    description_en: "Tap the man on the 1000-yen bill and he vents his complaints. 1,000 gripes in all (in Japanese).",
    controls: "タップ",
    controls_en: "Tap",
    path: "games/noguchi-guchi/index.html",
    color: "#c4302b",
    noScore: true,
  },
  {
    id: "aa-vs-27o",
    title: "AA vs 27o",
    title_en: "AA vs 27o",
    emoji: "🃏",
    icon: "games/aa-vs-27o/icon-192.png",
    description: "最弱ハンド27oで最強のAAに勝て！アイテムで場のカードを操作しよう。",
    description_en: "Beat the mighty AA with the lowly 27o! Use items to control the board.",
    controls: "タップ",
    controls_en: "Tap",
    path: "games/aa-vs-27o/index.html",
    color: "#1fa85c",
    scoreLabel: "自己ベスト",
    scoreLabel_en: "Best",
  },
  {
    id: "girigiri-crossing",
    title: "ぎりぎり横断歩道",
    title_en: "Last-Second Crossing",
    emoji: "🚶",
    icon: "games/girigiri-crossing/icon-192.png",
    description: "青信号が赤に変わる瞬間に、ぎりぎりで渡りきれ！",
    description_en: "Make it across right as the green light turns red!",
    controls: "タップ",
    controls_en: "Tap",
    path: "games/girigiri-crossing/index.html",
    color: "#f97316",
    scoreLabel: "自己ベスト",
    scoreLabel_en: "Best",
  },
  {
    id: "kan-marksheet",
    title: "勘でマークシート",
    title_en: "Guess the Bubbles",
    emoji: "✏️",
    icon: "games/kan-marksheet/icon-192.png",
    description: "制限時間45秒。答えは毎回ランダム。たよれるのは勘だけ。",
    description_en: "45 seconds. Random answers every time. All you have is your gut.",
    controls: "タップ",
    controls_en: "Tap",
    path: "games/kan-marksheet/index.html",
    color: "#e0262b",
    scoreLabel: "自己ベスト",
    scoreLabel_en: "Best",
  },
];
