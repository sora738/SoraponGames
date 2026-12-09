'use strict';

/* =========================================================
   AA vs 27o — game logic
   ========================================================= */

// ================== 言語（日本語 / English） ==================
// URL の ?lang=en・保存された設定（そらぽんGamesと共通）・端末の言語 の順で決める
const LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ja' || q === 'en') return q;
  try { const s = localStorage.getItem('minigame:lang'); if (s === 'ja' || s === 'en') return s; } catch (e) { /* ignore */ }
  return /^ja/i.test(navigator.language || '') ? 'ja' : 'en';
})();
const EN = LANG === 'en';
const T = (ja, en) => (EN ? en : ja); // 日本語と英語のどちらかを返す
document.documentElement.lang = LANG;
if (EN) {
  document.title = 'AA vs 27o — Flip the Worst Matchup';
  // data-en を持つ要素は英語に差し替える（data-en-label は aria-label）
  document.querySelectorAll('[data-en]').forEach(el => { el.innerHTML = el.dataset.en; });
  document.querySelectorAll('[data-en-label]').forEach(el => el.setAttribute('aria-label', el.dataset.enLabel));
}

// ================== 自己ベスト ==================
// このゲーム単体で保存する。そらぽんGamesに載せたとき（common.js があるとき）は一覧にも知らせる
const MG = window.MiniGame || null;
const GAME_ID = 'aa-vs-27o'; // ゲームの id（半角英数字とハイフン）
const BEST_KEY = 'minigame:best:' + GAME_ID; // そらぽんGamesと同じ保存名
function getBest() {
  try {
    let v = localStorage.getItem(BEST_KEY);
    // 以前の保存名（aa27o_best）の記録があれば引き継ぐ
    if (v === null) { v = localStorage.getItem('aa27o_best'); if (v !== null) localStorage.setItem(BEST_KEY, v); }
    return v === null ? null : Number(v);
  } catch (e) { return null; }
}
// 記録を保存し、新記録なら true を返す（大きいほど良い記録）
function saveBest(score) {
  if (MG) return MG.submit(GAME_ID, score);
  const prev = getBest();
  const isRecord = prev === null || score > prev;
  try { if (isRecord) localStorage.setItem(BEST_KEY, String(score)); } catch (e) { /* ignore */ }
  return isRecord;
}

// 長押しで文字が選択される・メニューが出るのを防ぐ
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('selectstart', e => e.preventDefault());

// ---------- cards ----------
const RANKS = '23456789TJQKA';
const SUITS = 'shdc';
const SYM = { s: '♠', h: '♥', d: '♦', c: '♣' };
const CPU_HOLE = ['Ac', 'Ah'];
const ME_HOLE = ['2s', '7d'];
const DEAD = [...CPU_HOLE, ...ME_HOLE];

const rv = c => RANKS.indexOf(c[0]) + 2;
const rankLabel = c => (c[0] === 'T' ? '10' : c[0]);
const RNAME = r => ({ 14: 'A', 13: 'K', 12: 'Q', 11: 'J' }[r] || String(r));
const fmt = n => n.toLocaleString('en-US');
const signed = n => (n >= 0 ? '+' : '-') + fmt(Math.abs(n));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = n => Math.floor(Math.random() * n);
const $ = id => document.getElementById(id);

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function combos(arr, k) {
  const res = [];
  const rec = (st, cur) => {
    if (cur.length === k) { res.push(cur.slice()); return; }
    for (let i = st; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return res;
}

// ---------- hand evaluation ----------
const CAT_JA = ['ハイカード', 'ワンペア', 'ツーペア', 'スリーカード', 'ストレート', 'フラッシュ', 'フルハウス', 'フォーカード', 'ストレートフラッシュ'];

/** Evaluates up to 5 cards. Straights/flushes need exactly 5 cards. */
function evalFive(codes) {
  const rs = codes.map(rv).sort((a, b) => b - a);
  const cnt = {};
  rs.forEach(r => (cnt[r] = (cnt[r] || 0) + 1));
  const groups = Object.entries(cnt).map(([r, c]) => ({ r: +r, c })).sort((a, b) => b.c - a.c || b.r - a.r);
  const five = codes.length === 5;
  const flush = five && codes.every(c => c[1] === codes[0][1]);
  let sHigh = 0;
  if (five && groups.length === 5) {
    if (rs[0] - rs[4] === 4) sHigh = rs[0];
    else if (rs.join() === '14,5,4,3,2') sHigh = 5;
  }
  const g = groups.map(x => x.r);
  let cat, ks;
  if (sHigh && flush) { cat = 8; ks = [sHigh]; }
  else if (groups[0].c === 4) { cat = 7; ks = g; }
  else if (groups[0].c === 3 && groups[1] && groups[1].c >= 2) { cat = 6; ks = [g[0], g[1]]; }
  else if (flush) { cat = 5; ks = rs; }
  else if (sHigh) { cat = 4; ks = [sHigh]; }
  else if (groups[0].c === 3) { cat = 3; ks = g; }
  else if (groups[0].c === 2 && groups[1] && groups[1].c === 2) { cat = 2; ks = g; }
  else if (groups[0].c === 2) { cat = 1; ks = g; }
  else { cat = 0; ks = rs; }
  return { cat, score: [cat, ...ks], cards: codes };
}
function cmpScore(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d;
  }
  return 0;
}
/** Best 5-card hand out of any number of cards (fewer than 5 → evaluated as-is). */
function bestHand(codes) {
  if (codes.length <= 5) return evalFive(codes);
  let best = null;
  for (const c of combos(codes, 5)) {
    const e = evalFive(c);
    if (!best || cmpScore(e.score, best.score) > 0) best = e;
  }
  return best;
}
function handLabel(e) {
  const k = e.score.slice(1).map(RNAME);
  if (EN) {
    switch (e.cat) {
      case 8: return k[0] === 'A' ? 'Royal Flush' : `Straight Flush (${k[0]} high)`;
      case 7: return `Four of a Kind (${k[0]})`;
      case 6: return `Full House (${k[0]} & ${k[1]})`;
      case 5: return `Flush (${k[0]} high)`;
      case 4: return `Straight (${k[0]} high)`;
      case 3: return `Three of a Kind (${k[0]})`;
      case 2: return `Two Pair (${k[0]} & ${k[1]})`;
      case 1: return `One Pair (${k[0]})`;
      default: return `High Card (${k[0]})`;
    }
  }
  switch (e.cat) {
    case 8: return k[0] === 'A' ? 'ロイヤルフラッシュ' : `ストレートフラッシュ（${k[0]}ハイ）`;
    case 7: return `フォーカード（${k[0]}）`;
    case 6: return `フルハウス（${k[0]}・${k[1]}）`;
    case 5: return `フラッシュ（${k[0]}ハイ）`;
    case 4: return `ストレート（${k[0]}ハイ）`;
    case 3: return `スリーカード（${k[0]}）`;
    case 2: return `ツーペア（${k[0]}・${k[1]}）`;
    case 1: return `ワンペア（${k[0]}）`;
    default: return `ハイカード（${k[0]}）`;
  }
}

// ---------- deck ----------
const PRED = {
  '7': c => c[0] === '7',
  '2': c => c[0] === '2',
  'A': c => c[0] === 'A',
  'no27': c => c[0] !== '2' && c[0] !== '7',
  'any': () => true,
};
function freshDeck() {
  const d = [];
  for (const r of RANKS) for (const s of SUITS) { const c = r + s; if (!DEAD.includes(c)) d.push(c); }
  return d;
}
const countIn = f => state.deck.filter(f).length;
function takeCard(c) {
  const i = state.deck.indexOf(c);
  if (i < 0) throw new Error('card not in deck: ' + c);
  state.deck.splice(i, 1);
  return c;
}
function drawRandom(f = PRED.any) {
  const pool = state.deck.filter(f);
  if (!pool.length) return null;
  return takeCard(pool[rand(pool.length)]);
}

// straight-flush draws: hole card + 3 suited board cards inside a 5-rank window
function fitsSF(ranks) {
  return [ranks, ranks.map(r => (r === 14 ? 1 : r))].some(rs =>
    new Set(rs).size === rs.length && Math.max(...rs) - Math.min(...rs) <= 4);
}
function sfDraws(hole, allowAce) {
  const s = hole[1], hr = rv(hole);
  const cand = state.deck.filter(c => c[1] === s && (allowAce || c[0] !== 'A'));
  return combos(cand, 3).filter(cb => fitsSF([hr, ...cb.map(rv)]));
}
function sfOptions(kind) {
  // 27o の SF ドローでは A を使わない（AA にセットを与えないため）
  return kind === '27' ? [...sfDraws('2s', false), ...sfDraws('7d', false)]
                       : [...sfDraws('Ac', true), ...sfDraws('Ah', true)];
}

// ---------- items ----------
const ITEMS = {
  flop: [
    { id: 'f72', name: '7と2を必ず一枚ずつ出す', score: 1, spec: { forced: ['7', '2'], total: 3 } },
    { id: 'fsf27', name: '27oをストレートフラッシュドローにする', score: 14, sf: '27' },
    { id: 'f7', name: '7を必ず一枚出す', score: 58, spec: { forced: ['7'], total: 3 } },
    { id: 'f2', name: '2を必ず一枚出す', score: 76, spec: { forced: ['2'], total: 3 } },
    { id: 'f2c', name: 'フロップを二枚しか引かない', score: 236, spec: { forced: [], total: 2 } },
    { id: 'fnone', name: '何もしない', score: 294, spec: { forced: [], total: 3 } },
    { id: 'fno27', name: '2も7も出さない', score: 641, spec: { forced: [], total: 3, fill: 'no27' } },
    { id: 'fsfAA', name: 'AAをストレートフラッシュドローにする', score: 840, sf: 'AA' },
    { id: 'fA1', name: 'Aを一枚出す', score: 1276, spec: { forced: ['A'], total: 3 } },
    { id: 'fA2', name: 'Aを二枚出す', score: 6317, spec: { forced: ['A', 'A'], total: 3 } },
  ],
  turn: [
    { id: 't7', name: '7を出す', score: 115, spec: { forced: ['7'], total: 1 } },
    { id: 't2', name: '2を出す', score: 134, spec: { forced: ['2'], total: 1 } },
    { id: 'tnone', name: '何もしない', score: 294, spec: { forced: [], total: 1 } },
    { id: 'tno27', name: '2も7も出さない', score: 493, spec: { forced: [], total: 1, fill: 'no27' } },
    { id: 'tskip', name: 'ターンを引かない', score: 671, skip: true },
    { id: 'tA', name: 'Aを出す', score: 1734, spec: { forced: ['A'], total: 1 } },
  ],
  river: [
    { id: 'r7', name: '7を出す', score: 149, spec: { forced: ['7'], total: 1 } },
    { id: 'r2', name: '2を出す', score: 176, spec: { forced: ['2'], total: 1 } },
    { id: 'rnone', name: '何もしない', score: 294, spec: { forced: [], total: 1 } },
    { id: 'rno27', name: '2も7も出さない', score: 421, spec: { forced: [], total: 1, fill: 'no27' } },
    { id: 'rskip', name: 'リバーを引かない', score: 467, skip: true },
    { id: 'rA', name: 'Aを出す', score: 2567, spec: { forced: ['A'], total: 1 } },
  ],
};
// アイテム名（英語）
const ITEM_EN = {
  f72: 'Deal one 7 and one 2', fsf27: 'Give 27o a straight flush draw', f7: 'Deal a 7', f2: 'Deal a 2',
  f2c: 'Deal only two flop cards', fnone: 'Do nothing', fno27: 'No 2s or 7s', fsfAA: 'Give AA a straight flush draw',
  fA1: 'Deal one Ace', fA2: 'Deal two Aces',
  t7: 'Deal a 7', t2: 'Deal a 2', tnone: 'Do nothing', tno27: 'No 2 or 7', tskip: 'Skip the turn', tA: 'Deal an Ace',
  r7: 'Deal a 7', r2: 'Deal a 2', rnone: 'Do nothing', rno27: 'No 2 or 7', rskip: 'Skip the river', rA: 'Deal an Ace',
};
if (EN) for (const k in ITEMS) ITEMS[k].forEach(it => { it.name = ITEM_EN[it.id]; });
const REDRAW = { flop: 250, turn: 150 };
const PHASE_TITLE = { flop: '① フロップを開く前', turn: '② ターンを開く前（4枚目）', river: '③ リバーを開く前（5枚目）' };
const PHASE_TAG = { flop: 'FLOP', turn: 'TURN', river: 'RIVER' };

function tier(score) { return score <= 20 ? 1 : score <= 150 ? 2 : score <= 300 ? 3 : score <= 900 ? 4 : 5; }
const TIER_LABEL = T(['', '27o超有利', '27o有利', '標準', '27o不利', '27o超不利'],
  ['', 'Great for 27o', 'Good for 27o', 'Neutral', 'Bad for 27o', 'Awful for 27o']);

function itemAvailable(it) {
  if (it.skip) return true;
  if (it.sf) return sfOptions(it.sf).length > 0;
  const { forced, total, fill } = it.spec;
  const need = {};
  forced.forEach(k => (need[k] = (need[k] || 0) + 1));
  for (const k in need) if (countIn(PRED[k]) < need[k]) return false;
  const rest = total - forced.length;
  return state.deck.length - forced.length >= rest && countIn(PRED[fill || 'any']) >= rest;
}
/** Returns [{code, locked}] — cards dealt by the item. Specified cards are locked. */
function dealItem(it) {
  if (it.skip) return [];
  if (it.sf) {
    const opts = sfOptions(it.sf);
    const pick = opts[rand(opts.length)];
    return shuffle(pick.map(c => ({ code: takeCard(c), locked: true })));
  }
  const { forced, total, fill } = it.spec;
  const out = forced.map(k => ({ code: drawRandom(PRED[k]), locked: true }));
  for (let i = forced.length; i < total; i++) out.push({ code: drawRandom(PRED[fill || 'any']), locked: false });
  return shuffle(out);
}
function findItem(id) {
  for (const k in ITEMS) { const it = ITEMS[k].find(x => x.id === id); if (it) return { phase: k, it }; }
  return null;
}

// ---------- state ----------
const state = {};
let bestScore = getBest();
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const GLYPH = {
  f72: '7·2', fsf27: 'SF', f7: '7', f2: '2', f2c: '✂', fnone: '—', fno27: '⊘', fsfAA: 'SF', fA1: 'A', fA2: 'AA',
  t7: '7', t2: '2', tnone: '—', tno27: '⊘', tskip: '✂', tA: 'A',
  r7: '7', r2: '2', rnone: '—', rno27: '⊘', rskip: '✂', rA: 'A',
};
const ROUND = {
  flop: { no: 'ROUND 1', title: T('フロップを開く前', 'Before the flop'), sweep: 'ROUND 1 ・ FLOP' },
  turn: { no: 'ROUND 2', title: T('ターンを開く前（4枚目）', 'Before the turn (4th card)'), sweep: 'ROUND 2 ・ TURN' },
  river: { no: 'FINAL ROUND', title: T('リバーを開く前（5枚目）', 'Before the river (5th card)'), sweep: 'FINAL ・ RIVER' },
};

// ---------- particles (canvas) ----------
const cv = $('fxCanvas');
const cx = cv.getContext('2d');
let parts = [], raf = 0;
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resizeCanvas);
resizeCanvas();
const R = (a, b) => a + Math.random() * (b - a);
function burst(x, y, o = {}) {
  const n = Math.round((o.n || 30) * (REDUCED ? 0.3 : 1));
  const colors = o.colors || ['#ffd84d', '#ffffff', '#ff7a1a'];
  for (let i = 0; i < n; i++) {
    const a = (o.angle ?? 0) + R(-(o.spread ?? Math.PI), o.spread ?? Math.PI);
    const s = R((o.speed || 7) * 0.35, o.speed || 7);
    const life = R(o.life?.[0] || 40, o.life?.[1] || 80);
    parts.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: o.grav ?? 0.18, life, max: life,
      sz: R(o.size?.[0] || 3, o.size?.[1] || 7), c: colors[rand(colors.length)], shape: o.shape || 'circle',
      rot: R(0, 6.28), vr: R(-0.3, 0.3), ch: '♠♥♦♣'[rand(4)], drag: o.drag ?? 0.985,
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function star(x, y, r) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r, a = (i * Math.PI) / 5 - Math.PI / 2;
    cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  cx.closePath(); cx.fill();
}
const SUIT_COL = { '♠': '#1e2328', '♥': '#e0263e', '♦': '#1f63e0', '♣': '#129a4a' };
function tick() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    cx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
    cx.fillStyle = p.c;
    if (p.shape === 'star') star(p.x, p.y, p.sz);
    else if (p.shape === 'rect') { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.sz, -p.sz / 2.5, p.sz * 2, p.sz / 1.25); cx.restore(); }
    else if (p.shape === 'suit') { cx.fillStyle = SUIT_COL[p.ch]; cx.font = `900 ${p.sz * 3}px sans-serif`; cx.fillText(p.ch, p.x, p.y); }
    else { cx.beginPath(); cx.arc(p.x, p.y, p.sz, 0, 6.28); cx.fill(); }
  }
  cx.globalAlpha = 1;
  raf = parts.length ? requestAnimationFrame(tick) : 0;
}
function centerOf(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function fireworks(ms = 4000) {
  const pal = [['#ffd84d', '#ff7a1a'], ['#ff6b7d', '#fff'], ['#5b9bff', '#bfe0ff'], ['#45d184', '#eaffd0'], ['#c58bff', '#fff']];
  const end = performance.now() + ms;
  const go = () => {
    if (performance.now() > end) return;
    burst(R(.12, .88) * innerWidth, R(.12, .45) * innerHeight, { n: 80, colors: pal[rand(pal.length)], speed: 8, grav: .07, life: [50, 95], size: [2, 4], drag: .97 });
    setTimeout(go, R(160, 340));
  };
  go();
}
function confettiRain(ms = 3500) {
  const cols = ['#ffd84d', '#e0263e', '#1f63e0', '#129a4a', '#ff7a1a', '#fff'];
  const end = performance.now() + ms;
  const go = () => {
    if (performance.now() > end) return;
    for (let i = 0; i < 6; i++) {
      parts.push({ x: R(0, innerWidth), y: -20, vx: R(-1.5, 1.5), vy: R(2, 5), g: .04, life: 260, max: 260, sz: R(5, 9),
        c: cols[rand(cols.length)], shape: Math.random() < .25 ? 'suit' : 'rect', rot: R(0, 6), vr: R(-.2, .2), ch: '♠♥♦♣'[rand(4)], drag: .995 });
    }
    if (!raf) raf = requestAnimationFrame(tick);
    setTimeout(go, 60);
  };
  go();
}
function flash(cls) {
  const f = document.createElement('div');
  f.className = 'flash ' + cls;
  $('fx').appendChild(f);
  setTimeout(() => f.remove(), 950);
}
async function sweep(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'sweep ' + cls;
  el.innerHTML = `<span>${text}</span>`;
  $('fx').appendChild(el);
  burst(innerWidth / 2, innerHeight / 2, { n: 40, shape: 'star', speed: 12, grav: .05, size: [4, 8] });
  await sleep(REDUCED ? 600 : 1250);
  el.remove();
}

// ---------- DOM: cards ----------
function frontHTML(c) {
  const r = rankLabel(c), s = SYM[c[1]];
  return `<div class="corner tl"><span class="cr">${r}</span><span class="cs">${s}</span></div>
          <div class="pip">${s}</div>
          <div class="corner br"><span class="cr">${r}</span><span class="cs">${s}</span></div>`;
}
function makeCard(code, faceUp = false) {
  const el = document.createElement('div');
  el.className = 'card' + (faceUp ? ' flipped' : '');
  el.dataset.code = code;
  el.innerHTML = `<div class="card-inner"><div class="face front suit-${code[1]}">${frontHTML(code)}</div><div class="face back"></div></div>`;
  return el;
}
function mini(code, cls = '') {
  return `<span class="mini suit-${code[1]} ${cls}"><b>${rankLabel(code)}</b><i>${SYM[code[1]]}</i></span>`;
}
const SUIT_BURST = { s: ['#ffffff', '#cfd6df', '#1e2328'], h: ['#ffffff', '#ff8a99', '#e0263e'], d: ['#ffffff', '#9cc0ff', '#1f63e0'], c: ['#ffffff', '#9fe8bd', '#129a4a'] };

/** Fly a face-down card from the deck into a container, then flip it with a burst. */
async function dealInto(container, el, { locked = false, fast = false } = {}) {
  container.appendChild(el);
  const pile = $('deckPile');
  const [px, py] = pile.offsetParent ? centerOf(pile) : [innerWidth / 2, 0];
  const [tx, ty] = centerOf(el);
  if (!REDUCED) {
    await el.animate([
      { transform: `translate(${px - tx}px, ${py - ty}px) rotate(-30deg) scale(.55)` },
      { transform: 'translate(0,0) rotate(4deg) scale(1.08)', offset: .8 },
      { transform: 'none' },
    ], { duration: fast ? 320 : 460, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished;
  }
  el.classList.add('flipped');
  await sleep(fast ? 180 : 300);
  el.classList.add('shine');
  const [x, y] = centerOf(el);
  if (locked) burst(x, y, { n: 60, colors: ['#ffd84d', '#fff3a0', '#ff9a1a'], shape: 'star', speed: 9, size: [3, 7] });
  else burst(x, y, { n: fast ? 14 : 28, colors: SUIT_BURST[el.dataset.code[1]], speed: 6, size: [2, 5] });
}

// ---------- DOM: board ----------
const SLOT_LABEL = ['FLOP', 'FLOP', 'FLOP', 'TURN', 'RIVER'];
const holders = [];
function buildBoard() {
  const board = $('board');
  board.innerHTML = '';
  holders.length = 0;
  SLOT_LABEL.forEach((lab, i) => {
    const slot = document.createElement('div');
    slot.className = 'slot' + (i >= 3 ? ' gap-left' : '');
    const h = document.createElement('div');
    h.className = 'slot-card';
    h.addEventListener('click', () => onSlotClick(i));
    slot.appendChild(h);
    slot.insertAdjacentHTML('beforeend', `<div class="slot-label">${lab}</div>`);
    board.appendChild(slot);
    holders.push(h);
  });
}
function clearSlot(i) { holders[i].innerHTML = ''; holders[i].className = 'slot-card'; }
async function placeCard(i) {
  const entry = state.board[i];
  const h = holders[i];
  h.innerHTML = '';
  h.classList.add('filled');
  const el = makeCard(entry.code);
  if (entry.locked) el.insertAdjacentHTML('beforeend', `<span class="badge" title="${T('指定条件で出たカード（引き直し不可）', 'Dealt by the item (cannot redraw)')}">🔒</span>`);
  if (entry.redrawn) el.insertAdjacentHTML('beforeend', `<span class="badge redrawn" title="${T('引き直したカード', 'Redrawn card')}">↻</span>`);
  await dealInto(h, el, { locked: entry.locked });
  updateDeckCount();
  await sleep(160);
}
function placeSkip(i, text) {
  const h = holders[i];
  h.className = 'slot-card filled';
  h.innerHTML = `<div class="slot-skip">${text}</div>`;
  const [x, y] = centerOf(h);
  burst(x, y, { n: 18, colors: ['#ffffff', '#d9d2c4'], speed: 4 });
}
async function replaceSlot(i, newCode) {
  const old = holders[i].querySelector('.card');
  if (old) {
    const [x, y] = centerOf(old);
    burst(x, y, { n: 50, colors: ['#ff4f5e', '#ff9a1a', '#ffd84d', '#fff'], speed: 10, grav: .25, size: [2, 6] });
    if (!REDUCED) await old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(40px,-90px) rotate(40deg) scale(.6)', opacity: 0, filter: 'blur(3px)' }],
      { duration: 380, easing: 'ease-in', fill: 'forwards' }).finished;
  }
  state.board[i] = { code: newCode, locked: false, redrawn: true };
  await placeCard(i);
}
async function dealHole(id, codes) {
  const box = $(id);
  box.innerHTML = '';
  for (const c of codes) await dealInto(box, makeCard(c), { fast: true });
}
const boardCodes = () => state.board.filter(b => b && b.code).map(b => b.code);
function updateDeckCount() { $('deckCount').textContent = state.deck.length; }

// ---------- info ----------
function updateHands() {
  const bc = boardCodes();
  const cpu = bestHand([...CPU_HOLE, ...bc]);
  const me = bestHand([...ME_HOLE, ...bc]);
  const setName = (el, txt) => { if (el.textContent !== txt) { el.textContent = txt; el.classList.remove('hn-pop'); void el.offsetWidth; el.classList.add('hn-pop'); } };
  setName($('cpuHand'), handLabel(cpu));
  setName($('meHand'), handLabel(me));
  const d = cmpScore(me.score, cpu.score);
  const set = (el, txt, tie) => { el.textContent = txt; el.classList.toggle('tie', !!tie); };
  set($('cpuLead'), d < 0 ? 'LEAD' : d === 0 ? 'TIE' : '', d === 0);
  set($('meLead'), d > 0 ? 'LEAD' : d === 0 ? 'TIE' : '', d === 0);
  updateDeckCount();
  return { cpu, me, d };
}

// ---------- equity (remaining streets dealt at random) ----------
const pct = v => (v * 100).toFixed(1) + '%';
// プリフロップは全1,712,304通りを厳密計算した値（27o勝ち 212,248 / 引分 6,236）
let preflopEq = { win: 212248 / 1712304, tie: 6236 / 1712304, lose: (1712304 - 212248 - 6236) / 1712304, exact: true, final: false };
function calcEquity() {
  const open = [];
  state.board.forEach((b, i) => { if (!b) open.push(i); });
  const k = open.length;
  if (k === 5 && preflopEq && state.deck.length === 48) return preflopEq;
  const bc = boardCodes();
  let w = 0, t = 0, n = 0;
  const one = extra => {
    const b = extra.length ? bc.concat(extra) : bc;
    const d = cmpScore(bestHand(ME_HOLE.concat(b)).score, bestHand(CPU_HOLE.concat(b)).score);
    if (d > 0) w++; else if (d === 0) t++;
    n++;
  };
  if (k === 0) one([]);
  else if (k <= 2) combos(state.deck, k).forEach(one); // exact
  else {
    // too many runouts to enumerate: Monte Carlo
    const deck = state.deck.slice();
    for (let s = 0; s < 6000; s++) {
      for (let i = 0; i < k; i++) { const j = i + rand(deck.length - i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      one(deck.slice(0, k));
    }
  }
  const r = { win: w / n, tie: t / n, lose: (n - w - t) / n, exact: k <= 2, final: k === 0 };
  if (k === 5 && state.deck.length === 48) preflopEq = r;
  return r;
}
const STAGES = T(['プリフロップ', 'フロップ', 'ターン', 'リバー'], ['Preflop', 'Flop', 'Turn', 'River']);
function stageName() {
  const b = state.board;
  return STAGES[b[4] ? 3 : b[3] ? 2 : b[0] ? 1 : 0];
}
let eqShown = null, eqAnim = 0;
function updateEquity() {
  const e = calcEquity();
  const st = stageName();
  state.eq = e;
  state.eqLog[st] = e.win;
  const prev = eqShown;
  eqShown = e;
  $('eqStage').textContent = e.final ? T(`${st}（確定）`, `${st} (final)`) : T(`${st}時点`, st);
  $('eqNote').textContent = e.final ? T('全カード確定', 'All cards are out')
    : T(`残りのカードがランダムに出た場合${e.exact ? '（全通り計算）' : '（約）'}`, `If the rest come at random${e.exact ? ' (exact)' : ' (approx.)'}`);
  $('eqW').style.width = e.win * 100 + '%';
  $('eqT').style.width = e.tie * 100 + '%';
  $('eqL').style.width = e.lose * 100 + '%';
  $('eqTie').textContent = pct(e.tie);
  const cntR = ch => state.deck.filter(c => c[0] === ch).length;
  $('eqDeck').textContent = T(`山札${state.deck.length}枚 ｜ 残り A:${cntR('A')} 7:${cntR('7')} 2:${cntR('2')}`,
    `Deck ${state.deck.length} ｜ Left A:${cntR('A')} 7:${cntR('7')} 2:${cntR('2')}`);
  // count-up
  const from = prev ? prev.win : e.win, fromL = prev ? prev.lose : e.lose;
  const id = ++eqAnim, t0 = performance.now();
  const step = now => {
    if (id !== eqAnim) return;
    const p = Math.min(1, (now - t0) / 800), q = 1 - Math.pow(1 - p, 3);
    $('eqMe').textContent = pct(from + (e.win - from) * q);
    $('eqCpu').textContent = pct(fromL + (e.lose - fromL) * q);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  const dEl = $('eqDelta');
  if (prev && Math.abs(e.win - prev.win) >= 0.0005) {
    const dv = (e.win - prev.win) * 100;
    dEl.textContent = (dv > 0 ? '▲' : '▼') + Math.abs(dv).toFixed(1);
    dEl.className = 'eq-delta ' + (dv > 0 ? 'up' : 'down');
    void dEl.offsetWidth;
    dEl.classList.add('dpop');
    const box = $('eq');
    box.classList.remove('glow-up', 'glow-down'); void box.offsetWidth;
    box.classList.add(dv > 0 ? 'glow-up' : 'glow-down');
    if (dv >= 15) { const [x, y] = centerOf($('eqW')); burst(x, y, { n: 50, shape: 'star', colors: ['#5b9bff', '#bfe0ff', '#fff'], speed: 8 }); }
  } else if (!prev) { dEl.textContent = ''; dEl.className = 'eq-delta'; }
}
/** After cards change: update equity and celebrate a lead change. */
async function checkLead() {
  updateEquity();
  const { d } = updateHands();
  const prev = state.prevD;
  state.prevD = d;
  if (d > 0 && prev <= 0) {
    const [x, y] = centerOf($('meHand'));
    burst(x, y, { n: 70, shape: 'star', speed: 10 });
    await sweep(T('逆転！ 27o LEAD', 'COMEBACK! 27o LEAD'), 'blue');
  } else if (d <= 0 && prev > 0) {
    await sweep(d === 0 ? T('並ばれた…', 'Tied up…') : T('AA 再逆転…', 'AA takes it back…'), 'red');
  }
}
let scoreAnim = 0;
function setScore(v, animate = true) {
  const el = $('score');
  const from = +el.dataset.v || 0;
  el.dataset.v = v;
  const id = ++scoreAnim;
  const t0 = performance.now(), dur = animate ? 800 : 0;
  const step = now => {
    if (id !== scoreAnim) return;
    const p = dur ? Math.min(1, (now - t0) / dur) : 1;
    const cur = Math.round(from + (v - from) * (1 - Math.pow(1 - p, 3)));
    el.textContent = fmt(cur);
    el.classList.toggle('negative', cur < 0);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function bumpHud() { const h = $('scoreHud'); h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump'); }
async function addScore(delta) {
  state.score += delta;
  const pop = document.createElement('div');
  pop.className = 'pop ' + (delta >= 0 ? 'plus' : 'minus');
  pop.textContent = signed(delta);
  $('fx').appendChild(pop);
  setTimeout(() => pop.remove(), 1550);
  const cx0 = innerWidth / 2, cy0 = innerHeight * 0.42;
  const [hx, hy] = centerOf($('score'));
  if (delta >= 0) {
    burst(cx0, cy0, { n: 50, shape: 'star', colors: ['#ffd84d', '#fff', '#ffb000'], speed: 11, grav: .1 });
    const n = REDUCED ? 3 : Math.min(18, 6 + Math.round(Math.log10(delta + 1) * 3));
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'coin';
      $('fx').appendChild(c);
      const sx = cx0 + R(-90, 90), sy = cy0 + R(-50, 50);
      c.animate([
        { transform: `translate(${sx}px, ${sy}px) scale(0)` },
        { transform: `translate(${sx + R(-60, 60)}px, ${sy - R(30, 90)}px) scale(1.2)`, offset: .3 },
        { transform: `translate(${hx}px, ${hy}px) scale(.6)` },
      ], { duration: 900, delay: 350 + i * 45, easing: 'cubic-bezier(.5,0,.7,1)', fill: 'both' }).finished.then(() => {
        c.remove(); bumpHud();
        if (i === n - 1) { setScore(state.score); burst(hx, hy, { n: 24, shape: 'star', speed: 5 }); }
      });
    }
  } else {
    flash('red');
    burst(cx0, cy0, { n: 60, colors: ['#ff4f5e', '#ff9aa6', '#fff'], speed: 12, grav: .3, shape: 'rect' });
    setScore(state.score);
    bumpHud();
    $('table').classList.remove('shake'); void $('table').offsetWidth; $('table').classList.add('shake');
  }
  await sleep(REDUCED ? 500 : 1200);
}
function renderBest() { $('best').textContent = bestScore === null ? '—' : fmt(bestScore); }
function historyTable(withTotal) {
  if (!state.history.length) return `<p class="empty">${T('まだアイテムを使っていません。', 'No items used yet.')}</p>`;
  const rows = state.history.map(h => `<tr>
      <td><span class="ph-tag ${h.phase}">${PHASE_TAG[h.phase]}</span>${h.label}</td>
      <td class="cards">${h.cards || ''}</td>
      <td class="d ${h.delta >= 0 ? 'plus' : 'minus'}">${signed(h.delta)}</td></tr>`).join('');
  const total = withTotal ? `<tr class="total"><td>${T('合計', 'Total')}</td><td></td><td class="d">${fmt(state.score)}</td></tr>` : '';
  return `<table class="hist">${rows}${total}</table>`;
}
function phaseGroup(p) { return p.split('-')[0]; }
function renderPhase() {
  const order = ['flop', 'turn', 'river', 'showdown'];
  const cur = order.indexOf(phaseGroup(state.phase));
  document.querySelectorAll('#phases li').forEach(li => {
    const i = order.indexOf(li.dataset.p);
    li.classList.toggle('active', i === cur);
    li.classList.toggle('done', i < cur);
  });
}

// ---------- item modal ----------
function openItemModal(key) {
  const r = ROUND[key];
  const bc = boardCodes();
  const { cpu, me } = updateHands();
  const boardTxt = bc.length ? bc.map(c => mini(c)).join(' ') : `<span class="empty">${T('まだなし', 'None yet')}</span>`;
  $('imPanel').innerHTML = `
    <div class="im-head">
      <div><div class="im-round">${r.no}</div><div class="im-title">${r.title}${T('：アイテムを選べ！', ': Pick an item!')}</div></div>
      <button class="im-peek" data-act="peek">${T('盤面を見る ▼', 'View table ▼')}</button>
    </div>
    <div class="im-status">
      <span><span class="lbl">${T('ボード', 'Board')}</span>${boardTxt}</span>
      <span><span class="lbl">${T('相手', 'CPU')}</span>${handLabel(cpu)}</span>
      <span><span class="lbl">${T('自分', 'You')}</span>${handLabel(me)}</span>
      <span><span class="lbl">${T('スコア', 'Score')}</span>${fmt(state.score)}</span>
      <span class="im-eq"><span class="lbl">${T('今の27o勝率', '27o win odds now')}</span><b>${pct(state.eq.win)}</b><small>${T('（このまま何もしない場合）', ' (if nothing changes)')}</small></span>
    </div>
    <div class="im-hint">${T('加算スコアが <b class="lo">低いほど27oに有利</b>、<b class="hi">高いほど27oに不利</b>（＝高得点）。',
      'Fewer points = <b class="lo">better for 27o</b>, more points = <b class="hi">worse for 27o</b> (= higher score).')}</div>
    <div class="items">${ITEMS[key].map((it, i) => {
      const ok = itemAvailable(it);
      const t = tier(it.score);
      return `<button class="item t${t}" style="--i:${i}" data-item="${it.id}" ${ok ? '' : 'disabled'}>
        <span class="item-top"><span class="it-glyph">${GLYPH[it.id]}</span><span class="it-tier">${TIER_LABEL[t]}</span></span>
        <span class="it-name">${it.name}</span>
        <span class="it-score">+${fmt(it.score)}<small>pts</small></span>
        ${ok ? '' : `<span class="it-na">${T('山札に条件を満たすカードがありません', 'No matching cards left in the deck')}</span>`}
      </button>`;
    }).join('')}</div>`;
  const m = $('itemModal');
  m.classList.remove('hidden', 'peek');
  const p = $('imPanel');
  p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
}
function closeItemModal() { $('itemModal').classList.add('hidden'); }

// ---------- dock (redraw decisions) ----------
function showDock(html) { const d = $('dock'); d.innerHTML = html; d.classList.remove('hidden'); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; }
function hideDock() { $('dock').classList.add('hidden'); holders.forEach(h => h.classList.remove('sel-ok', 'sel-locked')); }
function redrawableFlop() {
  const r = [];
  for (let i = 0; i < 3; i++) { const b = state.board[i]; if (b && b.code && !b.locked) r.push(i); }
  return r;
}
function showFlopDecision() {
  state.phase = 'flop-redraw'; renderPhase();
  const can = redrawableFlop().length > 0 && !state.flopRedrawUsed && state.deck.length > 0;
  showDock(`<h3>${T('フロップが開いた！', 'The flop is out!')}</h3>
    <p class="${can ? '' : 'warn'}">${can ? T('ターンへ進む前に、気に入らないカードを1枚だけ引き直せます。', 'Before the turn, you may redraw one card you don\'t like.')
      : T('🔒 フロップはすべて指定カードのため引き直しできません。', '🔒 Every flop card was dealt by the item, so none can be redrawn.')}</p>
    <div class="dock-btns">
      <button class="btn-gold" data-act="flopGo">${T('このまま進む<small>次のアイテム選択へ</small>', 'Continue<small>To the next item</small>')}</button>
      <button class="btn-red" data-act="flopRedraw" ${can ? '' : 'disabled'}>${T('1枚引き直す<small>-250 pts ・ 1回のみ</small>', 'Redraw 1 card<small>-250 pts ・ once only</small>')}</button>
    </div>`);
}
function showFlopSelect() {
  state.phase = 'flop-select';
  const ok = redrawableFlop();
  for (let i = 0; i < 3; i++) {
    const b = state.board[i];
    if (b && b.code) holders[i].classList.add(ok.includes(i) ? 'sel-ok' : 'sel-locked');
  }
  showDock(`<h3>${T('引き直すカードをクリック！', 'Tap the card to redraw!')}</h3>
    <p>${T('光っているカードを選ぶと <b class="neg">-250 pts</b> で別のカードに差し替わります（🔒は選べません）。',
      'Pick a glowing card to swap it for another for <b class="neg">-250 pts</b> (🔒 cards can\'t be picked).')}</p>
    <div class="dock-btns"><button class="btn-plain" data-act="flopCancel">${T('キャンセル', 'Cancel')}</button></div>`);
}
function showTurnDecision() {
  state.phase = 'turn-redraw'; renderPhase();
  const t = state.board[3];
  const can = t && t.code && !t.locked && !state.turnRedrawUsed && state.deck.length > 0;
  showDock(`<h3>${T('ターンが開いた！', 'The turn is out!')}</h3>
    <p class="${can ? '' : 'warn'}">${can ? T('リバーへ進む前に、ターンを1回だけ引き直せます。', 'Before the river, you may redraw the turn once.')
      : T('🔒 このターンは指定条件で出たカードのため引き直しできません。', '🔒 This turn card was dealt by the item, so it can\'t be redrawn.')}</p>
    <div class="dock-btns">
      <button class="btn-gold" data-act="turnGo">${T('このまま進む<small>最終アイテム選択へ</small>', 'Continue<small>To the final item</small>')}</button>
      <button class="btn-red" data-act="turnRedraw" ${can ? '' : 'disabled'}>${T('ターンを引き直す<small>-150 pts ・ 1回のみ</small>', 'Redraw the turn<small>-150 pts ・ once only</small>')}</button>
    </div>`);
}

// ---------- game flow ----------
async function startRound(key) {
  state.busy = true;
  hideDock();
  state.phase = key + '-item';
  renderPhase();
  await sweep(ROUND[key].sweep);
  state.busy = false;
  openItemModal(key);
}

async function onItem(id, btn) {
  if (state.busy) return;
  const f = findItem(id);
  if (!f || f.phase !== phaseGroup(state.phase) || !itemAvailable(f.it)) return;
  const { phase, it } = f;
  state.busy = true;
  document.querySelectorAll('#imPanel .item').forEach(b => b.classList.add(b === btn ? 'chosen' : 'faded'));
  const [bx, by] = centerOf(btn);
  burst(bx, by, { n: 50, shape: 'star', colors: ['#ffd84d', '#fff', getComputedStyle(btn).getPropertyValue('--tc').trim() || '#ff7a1a'], speed: 10 });
  await sleep(650);
  closeItemModal();
  state.phase = phase + '-dealing';
  await sleep(200);
  const dealt = dealItem(it);

  if (phase === 'flop') {
    for (let i = 0; i < 3; i++) {
      if (dealt[i]) { state.board[i] = dealt[i]; await placeCard(i); }
      else { state.board[i] = { skipped: true }; placeSkip(i, 'NO<br>CARD'); }
    }
  } else {
    const idx = phase === 'turn' ? 3 : 4;
    if (dealt[0]) { state.board[idx] = dealt[0]; await placeCard(idx); }
    else { state.board[idx] = { skipped: true }; placeSkip(idx, 'NO<br>CARD'); await sleep(300); }
  }
  const cardsTxt = dealt.length ? dealt.map(d => mini(d.code) + (d.locked ? '🔒' : '')).join('') : T('カードなし', 'No cards');
  state.history.push({ phase, label: it.name, delta: it.score, cards: cardsTxt });
  await addScore(it.score);
  await checkLead();
  state.busy = false;

  if (phase === 'flop') showFlopDecision();
  else if (phase === 'turn') { if (it.skip) startRound('river'); else showTurnDecision(); }
  else await showdown();
}

async function onSlotClick(i) {
  if (state.busy || state.phase !== 'flop-select') return;
  if (!redrawableFlop().includes(i)) return;
  state.busy = true;
  state.flopRedrawUsed = true;
  hideDock();
  const old = state.board[i].code;
  state.discard.push(old);
  const nc = drawRandom();
  await replaceSlot(i, nc);
  state.history.push({ phase: 'flop', label: T('フロップ1枚引き直し', 'Flop redraw'), delta: -REDRAW.flop, cards: `${mini(old, 'off')} → ${mini(nc)}` });
  await addScore(-REDRAW.flop);
  await checkLead();
  state.busy = false;
  startRound('turn');
}

async function turnRedraw() {
  const t = state.board[3];
  if (state.busy || !t || !t.code || t.locked || state.turnRedrawUsed) return;
  state.busy = true;
  state.turnRedrawUsed = true;
  hideDock();
  const old = t.code;
  state.discard.push(old);
  const nc = drawRandom();
  await replaceSlot(3, nc);
  state.history.push({ phase: 'turn', label: T('ターン引き直し', 'Turn redraw'), delta: -REDRAW.turn, cards: `${mini(old, 'off')} → ${mini(nc)}` });
  await addScore(-REDRAW.turn);
  await checkLead();
  state.busy = false;
  startRound('river');
}

const ACTIONS = {
  flopGo: () => startRound('turn'),
  flopRedraw: () => { if (!state.flopRedrawUsed && redrawableFlop().length) showFlopSelect(); },
  flopCancel: () => { hideDock(); showFlopDecision(); },
  turnGo: () => startRound('river'),
  turnRedraw,
  peek: () => $('itemModal').classList.add('peek'),
};

async function showdown() {
  state.busy = true;
  hideDock();
  state.phase = 'showdown';
  renderPhase();
  await sweep('SHOWDOWN!');
  const { cpu, me, d } = updateHands();
  const result = d > 0 ? 'win' : d === 0 ? 'tie' : 'lose';

  // VS panel
  const vs = document.createElement('div');
  vs.className = 'vs-panel';
  vs.innerHTML = `<div class="vs-row">
      <div class="vs-box l"><div class="who">${T('相手 AA', 'CPU AA')}</div><div class="hn">${handLabel(cpu)}</div></div>
      <div class="vs-mid">VS</div>
      <div class="vs-box r"><div class="who">${T('自分 27o', 'You 27o')}</div><div class="hn">${handLabel(me)}</div></div>
    </div>`;
  $('fx').appendChild(vs);
  await sleep(900);
  flash('white');
  const [lb, rb] = [vs.querySelector('.l'), vs.querySelector('.r')];
  if (result === 'win') { rb.classList.add('win'); lb.classList.add('lose'); }
  else if (result === 'lose') { lb.classList.add('win'); rb.classList.add('lose'); }
  else { lb.classList.add('lose'); rb.classList.add('lose'); }
  await sleep(900);
  vs.remove();

  // highlight deciding cards
  const best = result === 'win' ? me.cards : cpu.cards;
  const holeBox = result === 'win' ? $('meHole') : $('cpuHole');
  const all = [...holeBox.querySelectorAll('.card'), ...holders.map(h => h.querySelector('.card')).filter(Boolean)];
  all.forEach(el => el.classList.add(best.includes(el.dataset.code) ? 'best' : 'dim'));
  (result === 'win' ? $('cpuHole') : $('meHole')).querySelectorAll('.card').forEach(el => el.classList.add('dim'));

  const stamp = document.createElement('div');
  stamp.className = 'stamp ' + (result === 'win' ? 'win' : 'lose');
  stamp.textContent = result === 'win' ? 'WIN!' : result === 'tie' ? 'CHOP' : 'LOSE';
  $('fx').appendChild(stamp);

  let newBest = false;
  if (result === 'win') {
    if (saveBest(state.score)) {
      bestScore = state.score; newBest = true;
      renderBest();
    }
    flash('white');
    fireworks(5000);
    confettiRain(4000);
    all.filter(el => el.classList.contains('best')).forEach(el => { const [x, y] = centerOf(el); burst(x, y, { n: 40, shape: 'star', speed: 8 }); });
  } else {
    flash('red');
    $('table').classList.remove('shake'); void $('table').offsetWidth; $('table').classList.add('shake', 'lost');
    burst(innerWidth / 2, innerHeight / 2, { n: 90, colors: ['#3b4252', '#6b7280', '#e0263e'], shape: 'rect', speed: 14, grav: .35 });
  }
  await sleep(1900);
  stamp.remove();
  showEnd(result, cpu, me, newBest);
  state.busy = false;
}

// 公開URLが決まったらここに入れると、シェア投稿にURLが付きます
const SHARE_URL = '';
function shareUrl(text) {
  let u = SHARE_URL;
  try { if (!u && window.top === window.self && /^https?:/.test(location.href)) u = location.href.split('#')[0]; } catch (e) { /* ignore */ }
  return 'https://x.com/intent/tweet?text=' + encodeURIComponent(text) + '&hashtags=AAvs27o' + (u ? '&url=' + encodeURIComponent(u) : '');
}

function showEnd(result, cpu, me, newBest) {
  const win = result === 'win';
  const title = win ? 'YOU WIN!' : result === 'tie' ? 'CHOP…' : 'GAME OVER';
  const sub = win ? T('27o が AA を打ち破った！ スコア確定！', '27o took down AA! Score locked in!')
    : result === 'tie' ? T('引き分け（チョップ）はゲームオーバー', 'A tie (chop) means game over') : T('AA の壁は厚かった…', 'AA was just too strong…');
  const plus = state.history.filter(h => h.delta > 0).reduce((a, h) => a + h.delta, 0);
  const minus = state.history.filter(h => h.delta < 0).reduce((a, h) => a + h.delta, 0);
  const tl = STAGES.filter(s => state.eqLog[s] !== undefined);
  const timeline = tl.map((s, i) => `${i ? '<span class="tl-arrow">→</span>' : ''}<span class="tl-pt"><small>${s}</small><b>${pct(state.eqLog[s])}</b></span>`).join('');
  const vsRow = (tag, cls, e, res) => `
    <div class="ev-row ${res === 'WIN' ? 'winner' : ''}">
      <span class="ev-tag ${cls}">${tag}</span>
      <span class="ev-name">${handLabel(e)}</span>
      <span class="ev-cards">${e.cards.map(c => mini(c)).join('')}</span>
      <span class="ev-res">${res}</span>
    </div>`;
  const resL = win ? 'LOSE' : result === 'tie' ? 'CHOP' : 'WIN';
  const resR = win ? 'WIN' : result === 'tie' ? 'CHOP' : 'LOSE';
  const shareText = EN
    ? (win
      ? `[AA vs 27o] Beat the mighty AA with the lowly 27o! 🏆\nScore: ${fmt(state.score)}\n${handLabel(me)} vs ${handLabel(cpu)}\nWin odds: ${tl.map(s => pct(state.eqLog[s])).join('→')}`
      : `[AA vs 27o] Took on AA with the lowly 27o… and ${result === 'tie' ? 'chopped' : 'lost'} 😇\n${handLabel(me)} vs ${handLabel(cpu)}`)
    : (win
      ? `【AA vs 27o】最弱の27oで最強のAAに勝利！🏆\nスコア ${fmt(state.score)} 点\n${handLabel(me)} vs ${handLabel(cpu)}\n勝率推移 ${tl.map(s => pct(state.eqLog[s])).join('→')}`
      : `【AA vs 27o】最弱の27oでAAに挑んだけど…${result === 'tie' ? 'チョップ' : '敗北'}😇\n${handLabel(me)} vs ${handLabel(cpu)}`);
  $('endCard').innerHTML = `
    <div class="end-hero ${win ? 'win' : 'lose'}">
      <h1 class="end-title">${title}</h1>
      <p class="end-sub">${sub}</p>
    </div>
    <div class="end-body">
      <div class="es-center">
        <div class="es-lbl">FINAL SCORE${win && newBest ? '<span class="new-best">NEW BEST!</span>' : ''}</div>
        <div class="es-val ${win ? (state.score < 0 ? 'neg' : '') : 'void'}" id="endScore">0</div>
        <div class="es-note">${win ? `${T('ベスト', 'Best')} ${bestScore === null ? '—' : fmt(bestScore)}` : T('ゲームオーバーのためスコアは記録されません', 'Game over, so the score is not recorded')}</div>
      </div>
      <div class="end-vs">
        ${vsRow('AA', 'cpu', cpu, resL)}
        ${vsRow('27o', 'me', me, resR)}
      </div>
      <div class="end-tl"><div class="end-tl-h">${T('27o の勝率推移', '27o win odds over time')}</div><div class="tl">${timeline}</div></div>
      <div class="end-actions">
        <button class="btn-gold" id="btnAgain">${T('もう一度プレイ', 'Play again')}</button>
        <button class="btn-plain" id="btnTitle">${T('タイトルへ', 'Title')}</button>
      </div>
      <div class="ad-slot" id="ad-result"></div>
      <details class="end-details">
        <summary>${T(`スコア内訳・使用アイテム（${state.history.length}）`, `Score breakdown & items used (${state.history.length})`)}</summary>
        <div class="es-break">
          <div><span>${T('アイテム加算', 'Item points')}</span><b class="plus">+${fmt(plus)}</b></div>
          <div><span>${T('引き直し減点', 'Redraw penalties')}</span><b class="minus">${minus ? signed(minus) : '0'}</b></div>
        </div>
        ${historyTable(true)}
      </details>
    </div>`;
  $('endOverlay').classList.remove('hidden');
  $('endOverlay').scrollTop = 0;
  // count up
  const el = $('endScore'), target = state.score, t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / 1200);
    el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
    else if (win) { const [x, y] = centerOf(el); burst(x, y, { n: 60, shape: 'star', speed: 9 }); }
  };
  requestAnimationFrame(step);
  $('btnAgain').onclick = () => { $('endOverlay').classList.add('hidden'); resetGame(true); };
  $('btnTitle').onclick = () => { $('endOverlay').classList.add('hidden'); resetGame(false); $('titleOverlay').classList.remove('hidden'); };
}

async function resetGame(play) {
  Object.assign(state, {
    deck: freshDeck(), discard: [], board: [null, null, null, null, null], score: 0, history: [],
    phase: 'flop-item', flopRedrawUsed: false, turnRedrawUsed: false, busy: true, prevD: -1, eqLog: {},
  });
  eqShown = null;
  parts = [];
  $('table').classList.remove('shake', 'lost');
  $('fx').innerHTML = '';
  hideDock();
  closeItemModal();
  for (let i = 0; i < 5; i++) clearSlot(i);
  $('score').dataset.v = 0;
  setScore(0, false);
  renderBest();
  updateHands();
  updateEquity();
  renderPhase();
  $('cpuHole').innerHTML = ''; $('meHole').innerHTML = '';
  if (!play) { CPU_HOLE.forEach(c => $('cpuHole').appendChild(makeCard(c, true))); ME_HOLE.forEach(c => $('meHole').appendChild(makeCard(c, true))); state.busy = false; return; }
  await sleep(200);
  await dealHole('cpuHole', CPU_HOLE);
  await dealHole('meHole', ME_HOLE);
  state.busy = false;
  startRound('flop');
}

// ---------- static content ----------
const RANKING = [
  ['ストレートフラッシュ', 'Straight Flush ・ 同じスートで5枚連続', ['Jd', 'Td', '9d', '8d', '7d'], 5],
  ['フォーカード', 'Four of a Kind ・ 同じ数字が4枚', ['Qs', 'Qh', 'Qd', 'Qc', '5s'], 4],
  ['フルハウス', 'Full House ・ スリーカード＋ワンペア', ['Kh', 'Kc', 'Ks', '8d', '8h'], 5],
  ['フラッシュ', 'Flush ・ 同じスートが5枚', ['Ac', 'Jc', '8c', '6c', '3c'], 5],
  ['ストレート', 'Straight ・ 数字が5枚連続', ['9s', '8h', '7d', '6c', '5s'], 5],
  ['スリーカード', 'Three of a Kind ・ 同じ数字が3枚', ['7c', '7h', '7s', 'Kd', '2h'], 3],
  ['ツーペア', 'Two Pair ・ ペアが2組', ['Jh', 'Js', '4d', '4c', 'As'], 4],
  ['ワンペア', 'One Pair ・ 同じ数字が2枚', ['Td', 'Th', 'Ks', '8c', '3d'], 2],
  ['ハイカード', 'High Card ・ 役なし（一番高いカードで勝負）', ['Ah', 'Qd', '9s', '6c', '3h'], 1],
];
// 英語のときの役の説明
const RANKING_EN = [
  'Five in a row, all the same suit', 'Four cards of the same rank', 'Three of a Kind + One Pair',
  'Five cards of the same suit', 'Five ranks in a row', 'Three cards of the same rank',
  'Two different pairs', 'Two cards of the same rank', 'No hand (highest card wins)',
];
function rankTableHTML() {
  return RANKING.map(([ja, en, cards, used], i) => `
    <div class="rank-row">
      <span class="rank-no">${i + 1}</span>
      <span class="rank-name">${EN ? `${en.split(' ・ ')[0]}<small>${RANKING_EN[i]}</small>` : `${ja}<small>${en}</small>`}</span>
      <span class="rank-cards">${cards.map((c, j) => mini(c, j < used ? 'hit' : 'off')).join('')}</span>
    </div>`).join('');
}
function rulesHTML() {
  const tbl = (key, cap, redraw) => `<table><caption>${cap}</caption>
    ${ITEMS[key].map(it => `<tr><td>${it.name}</td><td>+${fmt(it.score)}</td></tr>`).join('')}
    ${redraw ? `<tr class="neg"><td>${redraw[0]}</td><td>-${redraw[1]}</td></tr>` : ''}</table>`;
  if (EN) return `
  <div class="rules-sec"><h3>Basic rules</h3><ul>
    <li>The CPU always holds <b>A♣ A♥</b> and you always hold <b>2♠ 7♦</b>. The other 48 cards make up the deck.</li>
    <li>Before the flop, the turn and the river, an item picker pops up and you choose one. Cards that meet the item's condition are drawn first; the rest come from the deck completely at random.</li>
    <li>Cards that have been dealt or thrown away by a redraw never come back. Items with no matching cards left in the deck can't be picked.</li>
    <li>At the showdown you <b>win if your best 5-card hand beats AA</b>. <b>A loss or a tie (chop) is game over</b> (the score is not recorded).</li>
    <li>If an item that skips cards leaves fewer than 5 board cards, hands are compared using all hole and board cards (with fewer than 5 cards, straights and flushes can't be made).</li>
  </ul></div>
  <div class="rules-sec"><h3>Score</h3><ul>
    <li>You start at <b>0</b>. The item that helps 27o the most is worth <b>+1</b>; the worse an item is for 27o, the more points it adds.</li>
    <li><b>Flop redraw (-250)</b>: after the flop, you may swap one card of your choice, once.</li>
    <li><b>Turn redraw (-150)</b>: after the turn, you may swap it once (not if you chose "Skip the turn"). There is no river redraw.</li>
    <li><b>Cards dealt by the item's condition</b> (Ace / 7 / 2 / one 7 and one 2 / straight flush draw) are 🔒 locked and can't be redrawn. A redrawn card is thrown away, so you always get a different card.</li>
    <li><b>Scores can go negative</b> (no lower limit). Example: redrawing the flop after a +1 item gives -249.</li>
  </ul></div>
  <div class="rules-sec"><h3>Score table</h3><div class="score-tables">
    ${tbl('flop', '① Before the flop', ['Flop redraw', 250])}
    ${tbl('turn', '② Before the turn', ['Turn redraw', 150])}
    ${tbl('river', '③ Before the river', null)}
  </div></div>`;
  return `
  <div class="rules-sec"><h3>基本ルール</h3><ul>
    <li>相手（CPU）は <b>A♣ A♥</b>、自分は <b>2♠ 7♦</b> で固定。この4枚を除く48枚の山札を使います。</li>
    <li>フロップ前・ターン前・リバー前に毎回アイテム選択画面が出るので、1つ選びます。指定条件を満たすカードを優先して抽選し、それ以外は山札から完全ランダムで引きます。</li>
    <li>一度出たカード・引き直しで破棄したカードは二度と出ません。山札に条件を満たすカードがないアイテムは選べません。</li>
    <li>ショーダウンで自分の最強5枚の役が AA を<b>上回れば勝利</b>。<b>負け・引き分け（チョップ）はゲームオーバー</b>（スコアは記録されません）。</li>
    <li>カードを引かないアイテムでボードが5枚未満になった場合は、手札とボードの全カードで役を比べます（5枚未満ではストレート・フラッシュは成立しません）。</li>
  </ul></div>
  <div class="rules-sec"><h3>スコア</h3><ul>
    <li>初期スコアは <b>0</b>。27o が最も勝ちやすいアイテムを <b>+1</b> とし、27o に不利なアイテムほど高いスコアが加算されます。</li>
    <li><b>フロップ1枚引き直し（-250）</b>：フロップが開いた後、1回だけ選んだ1枚を差し替えられます。</li>
    <li><b>ターン引き直し（-150）</b>：ターンが開いた後、1回だけ差し替えられます（「ターンを引かない」を選んだ場合は不可）。リバーに引き直しはありません。</li>
    <li>直前のアイテムの<b>指定条件で出たカード</b>（Aを出す／7を出す／2を出す／7と2を一枚ずつ／ストレートフラッシュドロー）は🔒ロックされ、引き直せません。引き直すと元のカードは破棄され、必ず別のカードが出ます。</li>
    <li><b>マイナススコアもあり</b>です（下限なし）。例：+1 のアイテムの後にフロップを引き直すと -249。</li>
  </ul></div>
  <div class="rules-sec"><h3>スコア表</h3><div class="score-tables">
    ${tbl('flop', '① フロップを開く前', ['フロップ1枚引き直し', 250])}
    ${tbl('turn', '② ターンを開く前', ['ターン引き直し', 150])}
    ${tbl('river', '③ リバーを開く前', null)}
  </div></div>`;
}

// ---------- init ----------
function init() {
  buildBoard();
  document.querySelectorAll('[data-ranks]').forEach(el => (el.innerHTML = rankTableHTML()));
  $('rulesBody').innerHTML = rulesHTML();
  CPU_HOLE.forEach(c => $('muCpu').appendChild(makeCard(c, true)));
  ME_HOLE.forEach(c => $('muMe').appendChild(makeCard(c, true)));

  const onAct = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.item) onItem(b.dataset.item, b);
    else if (b.dataset.act && ACTIONS[b.dataset.act] && !state.busy) ACTIONS[b.dataset.act]();
  };
  $('imPanel').addEventListener('click', onAct);
  $('dock').addEventListener('click', onAct);
  $('imTab').onclick = () => $('itemModal').classList.remove('peek');

  const open = id => $(id).classList.remove('hidden');
  $('btnRanks').onclick = () => open('ranksModal');
  $('titleRanks').onclick = () => open('ranksModal');
  $('btnRules').onclick = () => open('rulesModal');
  $('titleRules').onclick = () => open('rulesModal');
  $('btnHistory').onclick = () => { $('historyBody').innerHTML = historyTable(true); open('historyModal'); };
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.classList.add('hidden'); });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
  });
  $('btnStart').onclick = () => {
    $('titleOverlay').classList.add('hidden');
    flash('white');
    burst(innerWidth / 2, innerHeight / 2, { n: 120, shape: 'star', speed: 16, grav: .08 });
    resetGame(true);
  };
  resetGame(false);
}
init();
