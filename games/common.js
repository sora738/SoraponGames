// 全ゲーム共通のヘルパー（記録の保存など）
window.MiniGame = {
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
    try {
      // プラットフォーム内で開かれている場合は親に通知
      window.parent.postMessage({ type: "minigame:score", id, score }, "*");
    } catch (_) {}
    return isRecord;
  },
};

// ゲーム中に Esc を押したらプラットフォームに戻る
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && window.parent !== window) {
    window.parent.postMessage({ type: "minigame:exit" }, "*");
  }
});
