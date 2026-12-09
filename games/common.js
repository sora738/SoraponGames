// 全ゲーム共通のヘルパー（記録の保存・広場との行き来など）
(function () {
  // common.js は games/common.js にあるので、その1つ上が広場（index.html）
  const scriptSrc = document.currentScript && document.currentScript.src;
  // （PC でファイルを直接開いて確認するときはフォルダが開かないよう index.html を付ける）
  const hubPath = location.protocol === "file:" ? "../index.html" : "../";
  const HUB_URL = scriptSrc ? new URL(hubPath, scriptSrc).href : "../../";
  const inHub = window.parent !== window;

  // このゲームの id（games/<id>/index.html のフォルダ名）。広場のページでは null
  const gamesBase = scriptSrc ? new URL("./", scriptSrc).href : null; // …/games/
  const here = location.href.split("#")[0].split("?")[0];
  const rest = gamesBase && here.startsWith(gamesBase) ? here.slice(gamesBase.length) : "";
  const GAME_ID = rest.includes("/") ? decodeURIComponent(rest.split("/")[0]) : null;

  window.MiniGame = {
    hubUrl: HUB_URL,
    gameId: GAME_ID,

    key(id) {
      return "minigame:best:" + id;
    },

    getBest(id) {
      const v = localStorage.getItem(this.key(id));
      return v === null ? null : Number(v);
    },

    // 記録を送信。新記録なら true を返す
    submit(id, score, { lowerIsBetter = false } = {}) {
      const best = this.getBest(id);
      const isRecord =
        best === null || (lowerIsBetter ? score < best : score > best);
      if (isRecord) localStorage.setItem(this.key(id), String(score));
      if (inHub) window.parent.postMessage({ type: "minigame:score", id, score }, "*");
      return isRecord;
    },

    // 広場（一覧）に戻る
    goHome() {
      if (inHub) window.parent.postMessage({ type: "minigame:exit" }, "*");
      else location.href = HUB_URL;
    },

    // 別のゲームを開く（例: MiniGame.openGame("my-game")）
    openGame(id) {
      if (inHub) window.parent.postMessage({ type: "minigame:open", id }, "*");
      else location.href = HUB_URL + "#" + encodeURIComponent(id);
    },

    // 「そらぽんGamesで開く」ボタンの表示・非表示（ゲームの画面と重なるときに使う）
    // 例: プレイ中は MiniGame.showHomeButton(false)、タイトル画面で MiniGame.showHomeButton(true)
    showHomeButton(show) {
      homeButtonVisible = show;
      if (homeButton) homeButton.style.display = show ? "" : "none";
    },
  };
  let homeButton = null;
  let homeButtonVisible = true;

  // 長押しで出るメニューと文字選択を防ぐ（入力欄は除く）
  const isInput = (el) => el && el.closest && el.closest("input, textarea");
  document.addEventListener("contextmenu", (e) => { if (!isInput(e.target)) e.preventDefault(); });
  document.addEventListener("selectstart", (e) => { if (!isInput(e.target)) e.preventDefault(); });

  // 広場の中で開いたときの余白の調整（iPhone のホーム画面から開いたとき用）
  // iPhone では iframe の中にも画面の上端（ノッチ）・下端（ホームバー）の余白の値
  // env(safe-area-inset-*) が渡される。上は広場のバーが余白を取っているので二重になり、
  // ゲームの上に余計な帯ができてしまう。そこで、ページ全体（html）を余白の分だけ
  // 画面の外へ広げて、ゲームが取った余白を見えないところへ押し出す。
  // 下はホームバーにかからないよう少しだけ残す。単体で開いたときは何もしない。
  if (inHub) {
    const KEEP_BOTTOM = 12; // 下に残す余白（px）
    const fitSafeArea = () => {
      const root = document.documentElement;
      const probe = document.createElement("div");
      probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;" +
        "padding-top:env(safe-area-inset-top, 0px);padding-bottom:env(safe-area-inset-bottom, 0px)";
      root.appendChild(probe);
      const cs = getComputedStyle(probe);
      const top = parseFloat(cs.paddingTop) || 0;
      const bottom = Math.max(0, (parseFloat(cs.paddingBottom) || 0) - KEEP_BOTTOM);
      probe.remove();
      const s = root.style;
      if (top || bottom) {
        // transform を付けると、中の position:fixed の要素も html を基準に置かれる
        s.position = "fixed"; s.left = "0"; s.right = "0";
        s.top = -top + "px"; s.bottom = -bottom + "px";
        s.height = "auto"; s.transform = "translateZ(0)";
      } else {
        ["position", "left", "right", "top", "bottom", "height", "transform"].forEach((k) => (s[k] = ""));
      }
    };
    fitSafeArea();
    window.addEventListener("resize", fitSafeArea);
  }

  // ゲーム中に Esc を押したら広場に戻る
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && inHub) MiniGame.goHome();
  });

  // ゲームのファイルを直接開いたときは「広場へ」ボタンを表示する
  // （広場の中で開いているときは、広場側のバーがあるので出さない）
  if (!inHub && GAME_ID) {
    const addButton = () => {
      const a = document.createElement("a");
      a.href = HUB_URL + (GAME_ID ? "#" + encodeURIComponent(GAME_ID) : "");
      a.textContent = "🎮 そらぽんGamesで開く";
      a.title = "そらぽんGames（ほかのゲームもあるよ）";
      a.style.cssText = [
        "position:fixed", "z-index:9999",
        "top:max(10px, env(safe-area-inset-top))", "left:max(10px, env(safe-area-inset-left))",
        "background:rgba(15,23,42,0.85)", "color:#e2e8f0",
        "border:1px solid #334155", "border-radius:999px",
        "padding:8px 14px", "font:bold 13px sans-serif",
        "text-decoration:none", "backdrop-filter:blur(4px)",
      ].join(";");
      if (!homeButtonVisible) a.style.display = "none";
      homeButton = a;
      document.body.appendChild(a);
    };
    if (document.body) addButton();
    else document.addEventListener("DOMContentLoaded", addButton);
  }
})();
