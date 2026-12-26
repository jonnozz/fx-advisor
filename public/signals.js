// Nhận diện kiểu thị trường và tính tín hiệu của 5 bộ kết hợp (docs/strategies_trading_lab/03-ket-hop.md).
// Cùng một công thức cho app và cho backtest (research/backtest-systems.mjs); khớp với research/backtest.py.
// Nến: [openTime, open, high, low, close, volume, ...], chỉ gồm nến đã đóng.

export const FRAMES = { '5m': 300_000, '15m': 900_000, '1h': 3_600_000, '4h': 14_400_000, '1d': 86_400_000 };
const HOLD = { '5m': 576, '15m': 384, '1h': 240 };
const RECENT = 12;
const WARM_UP = 250;

// rr: target tính theo khoảng cách từ giá vào tới stop gốc của bộ. buffer: lùi stop thật thêm bấy nhiêu ATR14 để đỡ bị quét, target giữ nguyên.
export const SYSTEMS = [
  { id: 1, frame: '1h', videos: [28, 18, 20, 1, 21], base: 'channel', filters: ['trend4h', 'ema200', 'cmf'], rr: 3, buffer: 1, name: 'Phá swing theo kênh MA20, thuận trend 4H' },
  { id: 2, frame: '15m', videos: [36, 18, 20, 1, 6], base: 'abc', filters: ['trend4h', 'ema200', 'supertrends'], rr: 3, buffer: 1, name: 'Mẫu ABC + RSI, thuận trend 4H' },
  { id: 3, frame: '1h', videos: [8, 32, 56, 140, 6], base: 'engulfing', filters: ['pivot', 'volume', 'recentSupertrends'], rr: 2, buffer: 1, name: 'Engulfing + pivot ngày + volume' },
  { id: 4, frame: '15m', videos: [8, 56, 140, 18, 20], base: 'engulfing', filters: ['volume', 'trend4h', 'recentDonchian'], rr: 2, buffer: 1, name: 'Engulfing sau cú phá Donchian, thuận trend 4H' },
  { id: 5, frame: '5m', videos: [6, 18, 20, 14, 32], base: 'supertrends', filters: ['trend4h', 'macd4h', 'pivot'], rr: 1.5, buffer: 0, name: '3 Supertrend, thuận trend 4H' },
];

export const FILTER_NAMES = {
  trend4h: 'EMA50/200 khung 4H cùng hướng', ema200: 'giá đúng phía EMA200', cmf: 'Chaikin Money Flow 20 đúng phía 0',
  supertrends: '3 Supertrend cùng màu', pivot: 'giá đúng phía pivot P ngày', volume: 'volume trên MA20', macd4h: 'MACD khung 4H cùng hướng',
  recentSupertrends: '3 Supertrend vừa đổi màu trong 12 nến', recentDonchian: 'vừa phá Donchian 96 kèm LWTI và volume trong 12 nến',
};

// ---------- chỉ báo ----------
const smooth = (x, a) => { let p; return x.map((v) => (p = p === undefined ? v : p + a * (v - p))); };
const ema = (x, n) => smooth(x, 2 / (n + 1));
const rma = (x, n) => smooth(x, 1 / n);
const sma = (x, n) => { let s = 0; return x.map((v, i) => { s += v - (i >= n ? x[i - n] : 0); return i >= n - 1 ? s / n : NaN; }); };
const extreme = (x, n, better) => x.map((_, i) => {
  if (i < n - 1) return NaN;
  let m = x[i];
  for (let j = i - n + 1; j < i; j++) if (better(x[j], m)) m = x[j];
  return m;
});
const highest = (x, n) => extreme(x, n, (a, b) => a > b);
const lowest = (x, n) => extreme(x, n, (a, b) => a < b);
const sign = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const atr = (h, l, c, n) => rma(h.map((v, i) => { const p = c[Math.max(i - 1, 0)]; return Math.max(v - l[i], Math.abs(v - p), Math.abs(l[i] - p)); }), n);

function rsi(c, n) {
  const d = c.map((v, i) => (i ? v - c[i - 1] : 0));
  const [a, b] = [rma(d, n), rma(d.map(Math.abs), n)];
  return a.map((v, i) => (b[i] > 0 ? 50 + (50 * v) / b[i] : 50));
}

function supertrend(h, l, c, n, mult) {
  const a = atr(h, l, c, n);
  let up = (h[0] + l[0]) / 2 - mult * a[0], down = (h[0] + l[0]) / 2 + mult * a[0], dir = 1;
  const dirs = [1], line = [up];
  for (let i = 1; i < c.length; i++) {
    const mid = (h[i] + l[i]) / 2;
    const u = c[i - 1] > up ? Math.max(mid - mult * a[i], up) : mid - mult * a[i];
    const d = c[i - 1] < down ? Math.min(mid + mult * a[i], down) : mid + mult * a[i];
    dir = c[i] > down ? 1 : c[i] < up ? -1 : dir;
    [up, down] = [u, d];
    dirs.push(dir);
    line.push(dir > 0 ? up : down);
  }
  return { dirs, line };
}

/** Swing cần 5 nến mỗi bên nên chỉ được biết sau 5 nến. */
function swings(h, l, k = 5) {
  const high = [], low = [], points = [];
  for (let i = 0; i < h.length; i++) {
    high.push(i ? high[i - 1] : NaN);
    low.push(i ? low[i - 1] : NaN);
    const j = i - k;
    if (j < k) continue;
    let top = true, bottom = true;
    for (let q = j - k; q <= i; q++) { if (h[q] > h[j]) top = false; if (l[q] < l[j]) bottom = false; }
    if (top) high[i] = h[j];
    if (bottom) low[i] = l[j];
    if (top) points.push({ at: i, j, type: 1 });
    else if (bottom) points.push({ at: i, j, type: -1 });
  }
  return { high, low, points };
}

function adx(h, l, c, n = 14) {
  const up = h.map((v, i) => (i ? v - h[i - 1] : 0)), dn = l.map((v, i) => (i ? l[i - 1] - v : 0)), a = atr(h, l, c, n);
  const p = rma(up.map((v, i) => (v > dn[i] && v > 0 ? v : 0)), n).map((v, i) => (100 * v) / a[i]);
  const m = rma(dn.map((v, i) => (v > up[i] && v > 0 ? v : 0)), n).map((v, i) => (100 * v) / a[i]);
  return rma(p.map((v, i) => (100 * Math.abs(v - m[i])) / Math.max(v + m[i], 1e-9)), n);
}

const columns = (rows) => [1, 2, 3, 4, 5].map((i) => rows.map((r) => r[i]));

/** Bối cảnh khung lớn. at(t): giá trị của nến lớn đã đóng tại thời điểm t. */
function context(h4, daily) {
  const [, h, l, c] = columns(h4);
  const [e50, e200, strength] = [ema(c, 50), ema(c, 200), adx(h, l, c)];
  const slow = ema(c, 26), macd = ema(c, 12).map((v, i) => v - slow[i]), signal = ema(macd, 9);
  const lookup = (rows, frame, value) => {
    let i = -1;
    return (t) => {
      if (i >= 0 && rows[i][0] + frame > t) i = -1;
      while (i + 1 < rows.length && rows[i + 1][0] + frame <= t) i++;
      return i < 0 ? null : value(i);
    };
  };
  return {
    h4At: lookup(h4, FRAMES['4h'], (i) => ({ trend: sign(e50[i] - e200[i]), macd: sign(macd[i] - signal[i]), adx: strength[i] })),
    pivotAt: lookup(daily, FRAMES['1d'], (i) => (daily[i][2] + daily[i][3] + daily[i][4]) / 3),
  };
}

/** Kiểu thị trường: ADX14 khung 4H từ 20 là có trend, hướng theo EMA50/200. */
const regimeOf = ({ trend, adx: strength }) => (strength < 20 ? 0 : trend);
export const REGIME_NAMES = { 1: 'trend tăng', '-1': 'trend giảm', 0: 'đi ngang' };
export const situation = (regime, side) => (regime === 0 ? 'sideways' : regime === side ? 'withTrend' : 'againstTrend');

/** Tín hiệu và trạng thái từng bộ lọc của một khung thời gian. */
function analyseFrame(frame, rows, ctx) {
  const [o, h, l, c, v] = columns(rows), n = rows.length, next = (i) => (i + 1 < n ? o[i + 1] : c[i]);
  const e200 = ema(c, 200), r14 = rsi(c, 14), sw = swings(h, l), [mh, ml] = [sma(h, 20), sma(l, 20)];
  const v20 = sma(v, 20), v30 = sma(v, 30);
  const flow = sma(c.map((x, i) => (h[i] > l[i] ? ((x - l[i] - (h[i] - x)) / (h[i] - l[i])) * v[i] : 0)), 20);
  const st = [supertrend(h, l, c, 12, 3), supertrend(h, l, c, 10, 1), supertrend(h, l, c, 11, 2)];
  const all = c.map((_, i) => { const s = st[0].dirs[i] + st[1].dirs[i] + st[2].dirs[i]; return s === 3 ? 1 : s === -3 ? -1 : 0; });
  const [dh, dl] = [highest(h, 96), lowest(l, 96)], a25 = atr(h, l, c, 25), a14 = atr(h, l, c, 14);
  const lwti = ema(sma(c.map((x, i) => (i >= 25 ? x - c[i - 25] : 0)), 25).map((x, i) => (Number.isNaN(x) ? 0 : x / a25[i])), 20);

  const found = { channel: [], engulfing: [], supertrends: [], donchian: [], abc: [] };
  const add = (list, i, side, stop) => { if (side * (next(i) - stop) > 0) list.push({ i, side, stop }); };
  for (let i = WARM_UP + 1; i < n; i++) {
    if (c[i] > mh[i] && c[i] > sw.high[i - 1] && c[i - 1] <= sw.high[i - 2]) add(found.channel, i, 1, ml[i]);
    else if (c[i] < ml[i] && c[i] < sw.low[i - 1] && c[i - 1] >= sw.low[i - 2]) add(found.channel, i, -1, mh[i]);
    const [po, pc] = [o[i - 1], c[i - 1]], size = h[i] - l[i];
    if (pc < po && c[i] > po && o[i] <= pc && c[i] > e200[i] && r14[i] > 50) add(found.engulfing, i, 1, c[i] - 2 * size);
    else if (pc > po && c[i] < po && o[i] >= pc && c[i] < e200[i] && r14[i] < 50) add(found.engulfing, i, -1, c[i] + 2 * size);
    if (all[i] && all[i] !== all[i - 1]) add(found.supertrends, i, all[i], st[0].line[i]);
    const mid = (dh[i] + dl[i]) / 2;
    if (h[i] >= dh[i] && h[i - 1] < dh[i - 1] && lwti[i] > 0 && v[i] > v30[i] && c[i] > o[i]) add(found.donchian, i, 1, mid);
    else if (l[i] <= dl[i] && l[i - 1] > dl[i - 1] && lwti[i] < 0 && v[i] > v30[i] && c[i] < o[i]) add(found.donchian, i, -1, mid);
  }
  for (let q = 2; q < sw.points.length; q++) {
    const [A, B, C] = sw.points.slice(q - 2, q + 1), s = B.type;
    if (A.type !== -s || C.type !== -s) continue;
    const [pa, pb, pc] = s > 0 ? [l[A.j], h[B.j], l[C.j]] : [h[A.j], l[B.j], h[C.j]];
    if (!(s * (pc - pa) > 0 && s * (r14[B.j] - 50) > 0 && s * (r14[C.j] - r14[A.j]) > 0)) continue;
    const last = Math.min(C.j + 30, (sw.points[q + 1]?.at ?? n) - 1, n - 1);
    for (let i = Math.max(C.at, WARM_UP + 1); i <= last; i++) if (s * (c[i] - pb) > 0 && s * (c[i - 1] - pb) <= 0) found.abc.push({ i, side: s, stop: pc });
  }

  const recent = (list) => {
    const last = { 1: new Array(n).fill(-1e9), '-1': new Array(n).fill(-1e9) };
    for (const x of list) last[x.side][x.i] = x.i;
    for (const s of [1, -1]) for (let i = 1; i < n; i++) last[s][i] = Math.max(last[s][i], last[s][i - 1]);
    return (i, side) => i - last[side][i] <= RECENT;
  };
  const [nearSt, nearDc] = [recent(found.supertrends), recent(found.donchian)];
  const big = rows.map((r) => ctx.h4At(r[0] + FRAMES[frame])), pivot = rows.map((r) => ctx.pivotAt(r[0] + FRAMES[frame]));
  const filters = {
    trend4h: (i, s) => big[i]?.trend === s, macd4h: (i, s) => big[i]?.macd === s, ema200: (i, s) => sign(c[i] - e200[i]) === s,
    cmf: (i, s) => sign(flow[i]) === s, supertrends: (i, s) => all[i] === s, pivot: (i, s) => pivot[i] !== null && sign(c[i] - pivot[i]) === s,
    volume: (i) => v[i] > v20[i], recentSupertrends: nearSt, recentDonchian: nearDc,
  };
  return { found, filters, big, a14 };
}

/** Lệnh đi tới đâu: vào ở giá mở nến kế, nến chạm cả stop lẫn target thì tính thua. */
function follow(rows, frame, i, side, base, rr, room) {
  const stop = base - side * room;
  if (i + 1 >= rows.length) return { status: 'new', entry: rows[i][4], stop, target: rows[i][4] + rr * (rows[i][4] - base) };
  const entry = rows[i + 1][1], risk = side * (entry - stop), target = entry + rr * (entry - base);
  if (side * (entry - base) <= entry * 0.0003) return null;
  const end = i + HOLD[frame];
  for (let j = i + 1; j <= Math.min(end, rows.length - 1); j++) {
    const [, open, high, low, close] = rows[j], worst = side > 0 ? low : high, best = side > 0 ? high : low;
    if (side * (worst - stop) <= 0) { const exit = j === i + 1 || side * (open - stop) > 0 ? stop : open; return { status: 'lost', entry, stop, target, exit, exitIndex: j, r: (side * (exit - entry)) / risk }; }
    if (side * (best - target) >= 0) return { status: 'won', entry, stop, target, exit: target, exitIndex: j, r: (side * (target - entry)) / risk };
    if (j === end && j < rows.length - 1) return { status: 'expired', entry, stop, target, exit: close, exitIndex: j, r: (side * (close - entry)) / risk };
  }
  return { status: 'open', entry, stop, target };
}

/** candles: { '5m', '15m', '1h', '4h', '1d' }. Trả về kiểu thị trường, các lệnh và tình trạng bộ lọc hiện tại của từng bộ. */
export function analyse(candles) {
  const ctx = context(candles['4h'], candles['1d']), frames = {};
  const systems = SYSTEMS.map((system) => {
    const { frame, rr, buffer } = system, rows = candles[frame];
    const { found, filters, big, a14 } = (frames[frame] ??= analyseFrame(frame, rows, ctx));
    const trades = [];
    let busy = -1;
    for (const { i, side, stop } of found[system.base]) {
      if (i < busy || !system.filters.every((f) => filters[f](i, side))) continue;
      const result = follow(rows, frame, i, side, stop, rr, buffer * a14[i]);
      if (!result) continue;
      busy = result.exitIndex ?? Infinity; // còn lệnh đang chạy thì bộ này không vào thêm
      trades.push({ time: rows[i][0] + FRAMES[frame], side, regime: regimeOf(big[i]), ...result, exitTime: result.exitIndex && rows[result.exitIndex][0] + FRAMES[frame] });
    }
    const i = rows.length - 1;
    const now = Object.fromEntries([1, -1].map((s) => [s, { passed: system.filters.filter((f) => filters[f](i, s)), missing: system.filters.filter((f) => !filters[f](i, s)) }]));
    return { system, trades, now };
  });
  const last = candles['5m'].at(-1), state = ctx.h4At(last[0] + FRAMES['5m']);
  return { time: last[0] + FRAMES['5m'], price: last[4], regime: regimeOf(state), adx: state.adx, trend4h: state.trend, systems };
}
