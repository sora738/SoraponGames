// ゲームの登録リスト。ゲームを投稿するときはここに項目を追加します。
//
// 例:
//   {
//     id: "my-game",                     // フォルダ名と同じにする（半角英数字とハイフン）
//     title: "マイゲーム",
//     emoji: "🎯",                        // カードに表示するアイコン（icon がないとき）
//     icon: "games/my-game/icon.png",     // アイコン画像（任意。あれば emoji より優先）
//     description: "ゲームの説明文",
//     controls: "タップ",                  // 操作方法
//     path: "games/my-game/index.html",
//     color: "#3b82f6",                   // カードのテーマ色
//     scoreLabel: "ハイスコア",
//     lowerIsBetter: false,               // 手数・タイムなど小さいほど良いなら true
//   },
//
// 上に追加したものほど一覧の上に表示されます。

window.GAMES = [
  {
    id: "girigiri-crossing",
    title: "ぎりぎり横断歩道",
    emoji: "🚶",
    icon: "games/girigiri-crossing/icon-192.png",
    description: "青信号が赤に変わる瞬間に、ぎりぎりで渡りきれ！",
    controls: "タップ",
    path: "games/girigiri-crossing/index.html",
    color: "#f97316",
    scoreLabel: "自己ベスト",
  },
  {
    id: "kan-marksheet",
    title: "勘でマークシート",
    emoji: "✏️",
    icon: "games/kan-marksheet/icon-192.png",
    description: "制限時間45秒。答えは毎回ランダム。たよれるのは勘だけ。",
    controls: "タップ",
    path: "games/kan-marksheet/index.html",
    color: "#e0262b",
    scoreLabel: "自己ベスト",
  },
];
