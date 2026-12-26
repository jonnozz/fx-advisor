// Phần dùng chung cho các file chiến lược: chỉ báo, mẫu hình và mô phỏng lệnh. Khớp với research/backtest.py.
// Nến: [openTime, open, high, low, close, volume, ...], chỉ gồm nến đã đóng. Tín hiệu ở nến i chỉ được dùng dữ liệu tới nến i.
const filled = (n, v = NaN) => new Float64Array(n).fill(v);
export const map = (n, f) => Float64Array.from({ length: n }, (_, i) => f(i));
const smooth = (x, a) => { const o = new Float64Array(x.length); o[0] = x[0]; for (let i = 1; i < x.length; i++) o[i] = o[i - 1] + a * (x[i] - o[i - 1]); return o; };
export const ema = (x, n) => smooth(x, 2 / (n + 1));
export const rma = (x, n) => smooth(x, 1 / n);
export function sma(x, n) { const o = filled(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) o[i] = s / n; } return o; }
export function wma(x, n) { const o = filled(x.length), d = (n * (n + 1)) / 2; for (let i = n - 1; i < x.length; i++) { let s = 0; for (let k = 0; k < n; k++) s += x[i - k] * (n - k); o[i] = s / d; } return o; }
function extreme(x, n, sign) {
  const o = filled(x.length), q = []; let head = 0;
  for (let i = 0; i < x.length; i++) {
    while (q.length > head && sign * (x[i] - x[q[q.length - 1]]) >= 0) q.pop();
    q.push(i);
    if (q[head] <= i - n) head++;
    if (i >= n - 1) o[i] = x[q[head]];
  }
  return o;
}
export const highest = (x, n) => extreme(x, n, 1);
export const lowest = (x, n) => extreme(x, n, -1);
export const sign = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
export function rsi(c, n) { const d = map(c.length, (i) => (i ? c[i] - c[i - 1] : 0)), a = rma(d, n), b = rma(d.map(Math.abs), n); return map(c.length, (i) => (b[i] > 0 ? 50 + (50 * a[i]) / b[i] : 50)); }
export const atr = (h, l, c, n) => rma(map(c.length, (i) => { const p = c[Math.max(i - 1, 0)]; return Math.max(h[i] - l[i], Math.abs(h[i] - p), Math.abs(l[i] - p)); }), n);
/** mid: đường giữa để dựng dải, mặc định (high + low) / 2. */
export function supertrend(h, l, c, a, mult, mid) {
  const n = c.length, dir = filled(n, 1), line = filled(n), m = (i) => (mid ? mid[i] : (h[i] + l[i]) / 2);
  let up = m(0) - mult * a[0], dn = m(0) + mult * a[0];
  line[0] = up;
  for (let i = 1; i < n; i++) {
    let u = m(i) - mult * a[i], w = m(i) + mult * a[i];
    if (c[i - 1] > up) u = Math.max(u, up);
    if (c[i - 1] < dn) w = Math.min(w, dn);
    dir[i] = c[i] > dn ? 1 : c[i] < up ? -1 : dir[i - 1];
    [up, dn] = [u, w];
    line[i] = dir[i] > 0 ? up : dn;
  }
  return { dir, line };
}
export function heikinAshi(o, h, l, c) {
  const n = c.length, C = map(n, (i) => (o[i] + h[i] + l[i] + c[i]) / 4), O = new Float64Array(n);
  O[0] = (o[0] + c[0]) / 2;
  for (let i = 1; i < n; i++) O[i] = (O[i - 1] + C[i - 1]) / 2;
  return { O, C, H: map(n, (i) => Math.max(h[i], O[i], C[i])), L: map(n, (i) => Math.min(l[i], O[i], C[i])) };
}
/** Swing đã xác nhận (cần k nến hai bên): giá swing gần nhất, swing trước đó, và vị trí của nó. */
export function swings(h, l, k = 5) {
  const n = h.length, r = { high: filled(n), low: filled(n), prevHigh: filled(n), prevLow: filled(n), highAt: filled(n, -1), lowAt: filled(n, -1), prevHighAt: filled(n, -1), prevLowAt: filled(n, -1) };
  for (let i = 1; i < n; i++) {
    for (const key in r) r[key][i] = r[key][i - 1];
    const j = i - k;
    if (j < k) continue;
    let top = true, bottom = true;
    for (let q = j - k; q <= i; q++) { if (h[q] > h[j]) top = false; if (l[q] < l[j]) bottom = false; }
    if (top) { r.prevHigh[i] = r.high[i]; r.prevHighAt[i] = r.highAt[i]; r.high[i] = h[j]; r.highAt[i] = j; }
    if (bottom) { r.prevLow[i] = r.low[i]; r.prevLowAt[i] = r.lowAt[i]; r.low[i] = l[j]; r.lowAt[i] = j; }
  }
  return r;
}

const WARM_UP = 250;
const DAY = 86_400_000;

/** Bối cảnh của một khung: dữ liệu, chỉ báo hay dùng (tính một lần) và hàm tạo tín hiệu. */
export function createContext(frameMs, rows, h4, daily) {
  const n = rows.length, column = (r, k) => Float64Array.from(r, (x) => Number(x[k]));
  const [t, o, h, l, c, v] = [0, 1, 2, 3, 4, 5].map((k) => column(rows, k));
  const cache = {}, once = (key, f) => (cache[key] ??= f());
  const x = {
    n, t, o, h, l, c, v, frameMs, daily,
    get atr() { return once('atr', () => atr(h, l, c, 14)); },
    get swing() { return once('swing', () => swings(h, l)); },
    ema: (k) => once(`ema${k}`, () => ema(c, k)),
    sma: (k) => once(`sma${k}`, () => sma(c, k)),
    rsi: (k) => once(`rsi${k}`, () => rsi(c, k)),
    low: (k) => once(`low${k}`, () => lowest(l, k)),
    high: (k) => once(`high${k}`, () => highest(h, k)),
    volume: (k) => once(`vol${k}`, () => sma(v, k)),
    supertrend: (k, m) => once(`st${k}/${m}`, () => supertrend(h, l, c, atr(h, l, c, k), m)),
    three: () => once('three', () => { const s = [x.supertrend(12, 3), x.supertrend(10, 1), x.supertrend(11, 2)]; return map(n, (i) => { const k = s[0].dir[i] + s[1].dir[i] + s[2].dir[i]; return k === 3 ? 1 : k === -3 ? -1 : 0; }); }),
    /** FVG của nến i theo hướng s: [mép gần, mép xa] hoặc null. */
    gap: (i, s) => (i < 2 ? null : s > 0 ? (l[i] > h[i - 2] ? [l[i], h[i - 2]] : null) : h[i] < l[i - 2] ? [h[i], l[i - 2]] : null),
    up: (i, s) => (s > 0 ? h[i] : l[i]), // cực trị phía có lợi
    down: (i, s) => (s > 0 ? l[i] : h[i]), // cực trị phía bất lợi
    crossed: (a, b, i, s) => s * (a[i] - b[i]) > 0 && s * (a[i - 1] - b[i - 1]) <= 0,
    /** Vào ở giá mở nến sau. when(i, s) có tín hiệu không; stop(i, s); thoát bằng rr (bội số rủi ro), target(i, s) hoặc flip (đổi dấu). */
    market(when, stop, { rr, target, flip } = {}) {
      const out = [];
      for (let i = WARM_UP + 1; i < n; i++) for (const s of [1, -1]) if (when(i, s)) { out.push({ i, side: s, stop: stop(i, s), rr, target: target?.(i, s), flip }); break; }
      return out;
    },
    /** Quét mọi nến theo cả hai hướng; f trả về { limit?, stop, target?, rr? } hoặc null. */
    scan(f) {
      const out = [];
      for (let i = WARM_UP + 1; i < n; i++) for (const s of [1, -1]) { const setup = f(i, s); if (setup) out.push({ i, side: s, ...setup }); }
      return out;
    },
  };
  // Khung lớn: chỉ dùng nến đã đóng lúc nến này đóng.
  const at = (r, ms, value) => { let p = -1; return map(n, (i) => { while (p + 1 < r.length && r[p + 1][0] + ms <= t[i] + frameMs) p++; return p < 0 ? 0 : value(p); }); };
  const c4 = column(h4, 4), e50 = ema(c4, 50), e200 = ema(c4, 200), D = [2, 3, 4].map((k) => column(daily, k));
  x.trend4h = at(h4, 4 * 3600e3, (p) => sign(e50[p] - e200[p]));
  x.pivot = at(daily, DAY, (p) => (D[0][p] + D[1][p] + D[2][p]) / 3);
  x.dayHigh = at(daily, DAY, (p) => D[0][p]);
  x.dayLow = at(daily, DAY, (p) => D[1][p]);
  // FVG 4H gần nhất còn chưa bị đóng cửa xuyên qua, trong 30 nến 4H: [mép gần, mép xa].
  const [h4High, h4Low] = [column(h4, 2), column(h4, 3)], gaps = { 1: [], [-1]: [] };
  for (const s of [1, -1]) {
    let last = null;
    for (let p = 0; p < h4.length; p++) {
      if (last && (p - last.at > 30 || s * (c4[p] - last.zone[1]) < 0)) last = null;
      if (p > 1 && (s > 0 ? h4Low[p] > h4High[p - 2] : h4High[p] < h4Low[p - 2])) last = { at: p, zone: s > 0 ? [h4Low[p], h4High[p - 2]] : [h4High[p], h4Low[p - 2]] };
      gaps[s].push(last?.zone ?? null);
    }
  }
  const h4At = at(h4, 4 * 3600e3, (p) => p + 1);
  x.gap4h = (i, s) => (h4At[i] ? gaps[s][h4At[i] - 1] : null);
  return x;
}

export const FEES = { taker: 0.0005, maker: 0.0002 };
const HOLD = { 300000: 576, 900000: 384, 3600000: 240, 14400000: 120 };
const WAIT = 48; // số nến chờ khớp lệnh limit

/**
 * Chạy từng tín hiệu: chạm cả stop lẫn target trong một nến thì tính thua; mỗi chiến lược chỉ giữ một lệnh một lúc.
 * r là lời/lỗ sau phí, tính theo số tiền rủi ro. status: won, lost, closed (thoát theo luật hoặc hết hạn), open, new (vừa ra ở nến cuối), waiting (chờ khớp limit).
 */
export function simulate(x, signals, allow = () => true, fees = FEES) {
  const { n, o, h, l, c, frameMs } = x, hold = HOLD[frameMs], trades = [];
  let busy = -1;
  for (const { i, side: s, limit, stop, rr, target: fixed, flip } of [...signals].sort((a, b) => a.i - b.i)) {
    if (i < busy || !allow(i, s) || !Number.isFinite(stop)) continue;
    const base = { time: x.t[i] + frameMs, side: s, stop }, aim = (price) => (rr ? price + rr * (price - stop) : fixed);
    if (i + 1 >= n) {
      const entry = limit ?? c[i];
      if (s * (entry - stop) > entry * 0.0003 && !(aim(entry) !== undefined && s * (aim(entry) - entry) <= 0)) trades.push({ ...base, entry, target: aim(entry), limit: limit !== undefined, status: 'new' });
      continue;
    }
    let at = i + 1, entry = o[at], fee = fees.taker;
    if (limit !== undefined) {
      const goal = aim(limit);
      entry = NaN; fee = fees.maker;
      let missed = false;
      for (; at < Math.min(i + 1 + WAIT, n); at++) {
        if (s * (limit - x.down(at, s)) >= 0) { entry = s > 0 ? Math.min(limit, o[at]) : Math.max(limit, o[at]); break; }
        if (goal !== undefined && s * (x.up(at, s) - goal) >= 0) { missed = true; break; }
      }
      if (Number.isNaN(entry)) {
        if (!missed && at === n && n - i <= WAIT && s * (limit - stop) > limit * 0.0003) trades.push({ ...base, entry: limit, target: goal, limit: true, status: 'waiting' });
        continue;
      }
    }
    const risk = s * (entry - stop), target = aim(entry);
    if (risk <= entry * 0.0003 || (target !== undefined && s * (target - entry) <= 0)) continue;
    const trade = { ...base, entry, target, limit: limit !== undefined, enterTime: x.t[at], status: 'open' }, end = at + hold - 1;
    busy = Infinity;
    for (let j = at; j < Math.min(at + hold, n); j++) {
      let exit, exitFee = fees.taker;
      if (s * (x.down(j, s) - stop) <= 0) { exit = j === at || s * (o[j] - stop) > 0 ? stop : o[j]; trade.status = 'lost'; }
      else if (target !== undefined && s * (x.up(j, s) - target) >= 0 && (j > at || limit === undefined)) { exit = target; exitFee = fees.maker; trade.status = 'won'; }
      else if ((target === undefined && flip && flip[j] === -s) || j === end) { exit = c[j]; trade.status = 'closed'; }
      if (exit === undefined) continue;
      Object.assign(trade, { exit, exitTime: x.t[j] + frameMs, r: (s * (exit - entry) - fee * entry - exitFee * exit) / risk });
      busy = j;
      break;
    }
    trades.push(trade);
  }
  return trades;
}

// ---------- mẫu hình dùng chung ----------
/** Nến i nhấn chìm nến trước theo hướng s. */
export const engulfing = (x, i, s) => s * (x.c[i - 1] - x.o[i - 1]) < 0 && s * (x.c[i] - x.o[i - 1]) > 0 && s * (x.o[i] - x.c[i - 1]) <= 0;

/** Nến i đóng cửa vượt swing gần nhất, nến trước thì chưa. */
export function breaksSwing(x, i, s) {
  const level = s > 0 ? x.swing.high : x.swing.low;
  return s * (x.c[i] - level[i - 1]) > 0 && s * (x.c[i - 1] - level[i - 2]) <= 0;
}

/** Đường trailing stop kiểu Chandelier / UT Bot. */
export function trailing(price, a, mult) {
  const n = price.length, line = new Float64Array(n), dir = new Float64Array(n).fill(1);
  line[0] = price[0] - mult * a[0];
  for (let i = 1; i < n; i++) {
    const p = line[i - 1], room = mult * a[i];
    if (price[i] > p) line[i] = price[i - 1] > p ? Math.max(p, price[i] - room) : price[i] - room;
    else line[i] = price[i - 1] < p ? Math.min(p, price[i] + room) : price[i] + room;
    dir[i] = price[i] > line[i] ? 1 : -1;
  }
  return { dir, line };
}

/** Volume theo mức giá của 96 nến tới nến i: POC là mức nhiều volume nhất, value area chứa 70% volume. */
export function volumeProfile(x, i, span = 96, bins = 30) {
  const top = x.high(span)[i], bottom = x.low(span)[i], step = (top - bottom) / bins || 1, volume = new Float64Array(bins);
  for (let j = i - span + 1; j <= i; j++) {
    const a = Math.min(bins - 1, Math.floor((x.l[j] - bottom) / step)), b = Math.min(bins - 1, Math.floor((x.h[j] - bottom) / step));
    for (let k = a; k <= b; k++) volume[k] += x.v[j] / (b - a + 1);
  }
  const total = volume.reduce((p, q) => p + q, 0);
  let peak = 0;
  for (let k = 1; k < bins; k++) if (volume[k] > volume[peak]) peak = k;
  let [a, b, sum] = [peak, peak, volume[peak]];
  while (sum < 0.7 * total && (a > 0 || b < bins - 1)) {
    if (b === bins - 1 || (a > 0 && volume[a - 1] >= volume[b + 1])) sum += volume[--a];
    else sum += volume[++b];
  }
  return { poc: bottom + (peak + 0.5) * step, low: bottom + a * step, high: bottom + (b + 1) * step };
}

const nyFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' });
const nyOffsets = new Map();
export function newYork(ms) {
  const hour = Math.floor(ms / 3600e3);
  if (!nyOffsets.has(hour)) {
    const p = Object.fromEntries(nyFormat.formatToParts(hour * 3600e3).map((q) => [q.type, q.value]));
    nyOffsets.set(hour, { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) });
  }
  const { date, hour: h } = nyOffsets.get(hour);
  return { date, minute: h * 60 + Math.floor((ms % 3600e3) / 60_000) };
}

/** Quét mức thanh khoản, phá cấu trúc rồi vào. entry: fvg (chờ hồi về FVG), fib (hồi 0,618), inversion (đóng cửa vượt FVG ngược chiều). */
export function sweep(x, { daily = false, entry, span, look, minRr, closeInside = false }) {
  const { n, o, c, l, h } = x, out = [], { high, low } = x.swing, tops = x.high(look), bottoms = x.low(look);
  for (const s of [1, -1]) {
    const levels = daily ? (s > 0 ? x.dayLow : x.dayHigh) : s > 0 ? low : high;
    for (let i = Math.max(look, 1); i < n; i++) {
      const lv = levels[i];
      let ext = x.down(i, s);
      if (!lv || Number.isNaN(lv) || s * (lv - ext) <= 0 || s * (lv - o[i]) > 0 || (closeInside && s * (c[i] - lv) <= 0)) continue;
      const bos = (s > 0 ? high : low)[i];
      let target = (s > 0 ? tops : bottoms)[i - 1], done = i, gap = NaN;
      if (entry === 'inversion') for (let t = i; t > i - 15 && t > 1; t--) { const g = x.gap(t, -s); if (g) { gap = g[1]; break; } }
      for (let j = i + 1; j < Math.min(i + span, n); j++) {
        ext = s > 0 ? Math.min(ext, l[j]) : Math.max(ext, h[j]);
        done = j;
        if (entry === 'inversion') {
          if (!(s * (c[j] - gap) > 0)) continue;
          if (s * (target - c[j]) >= minRr * s * (c[j] - ext)) out.push({ i: j, side: s, stop: ext, target });
          break;
        }
        if (Number.isNaN(bos) || s * (c[j] - bos) <= 0) continue;
        if (s * (bos - lv) <= 0) break;
        let top = x.up(i, s), limit;
        for (let t = i; t <= j; t++) top = s > 0 ? Math.max(top, h[t]) : Math.min(top, l[t]);
        if (entry === 'fib') { limit = top - 0.618 * (top - ext); target = top; } else {
          for (let t = j; t > i + 1; t--) { const g = x.gap(t, s); if (g) { limit = g[0]; break; } }
          if (s * (target - top) < 0) target = top;
        }
        if (limit !== undefined && s * (limit - ext) > 0 && s * (target - limit) >= minRr * s * (limit - ext)) out.push({ i: j, side: s, limit, stop: ext, target });
        break;
      }
      i = done;
    }
  }
  return out.filter((q) => q.i > 250);
}

/** Vùng vào lệnh trong nhịp vừa phá cấu trúc: demand (nến gốc, nửa giá tốt, tối thiểu 2,5R) hoặc golden (FVG ở 0,618-0,79). */
export function zones(x, mode) {
  const { o, c } = x, sw = x.swing;
  return x.scan((i, s) => {
    const base = (s > 0 ? sw.low : sw.high)[i], before = (s > 0 ? sw.prevLow : sw.prevHigh)[i];
    if (!breaksLevel(x, i, s) || !(s * (base - before) > 0)) return null;
    const top = x.up(i, s), leg = s * (top - base);
    if (leg < 2 * x.atr[i]) return null;
    const [z1, z2] = [0.618, 0.79].map((k) => top - s * k * leg);
    for (let t = i; t > i - 25; t--) {
      if (mode === 'demand') {
        if (s * (c[t] - o[t]) <= 1.2 * x.atr[t] || s * (c[t - 1] - o[t - 1]) > 0) continue;
        const limit = x.up(t - 1, s), stop = x.down(t - 1, s) - s * 0.1 * x.atr[t], risk = s * (limit - stop);
        return s * (limit - base) <= 0.5 * leg && s * (top - limit) >= 2.5 * risk && risk > 0 ? { limit, stop, target: top } : null;
      }
      const g = x.gap(t, s);
      if (g && s * (g[0] - z2) >= 0 && s * (z1 - g[1]) >= 0) return { limit: s > 0 ? Math.min(g[0], z1) : Math.max(g[0], z1), stop: z2 - s * 0.25 * x.atr[i], target: top };
    }
    return null;
  });
}
const breaksLevel = (x, i, s) => { const level = (s > 0 ? x.swing.high : x.swing.low)[i - 1]; return s * (x.c[i] - level) > 0 && s * (x.c[i - 1] - level) <= 0; };

/** Trend Meter: hướng khi cả 5 thành phần đồng ý (0 nếu không) và hướng của riêng MACD. */
export function trendMeter(x) {
  const m = map(x.n, (i) => x.ema(8)[i] - x.ema(21)[i]), signal = ema(m, 5), macd = map(x.n, (i) => sign(m[i] - signal[i]));
  const all = map(x.n, (i) => {
    const s = macd[i];
    return s * (x.rsi(13)[i] - 50) > 0 && s * (x.rsi(5)[i] - 50) > 0 && s * (x.ema(5)[i] - x.ema(11)[i]) > 0 && s * (x.ema(13)[i] - x.sma(36)[i]) > 0 ? s : 0;
  });
  return { all, macd };
}

/** Kênh hồi quy tuyến tính n nến tới nến i: độ dốc mỗi nến, giá giữa kênh, nửa bề rộng (2 độ lệch chuẩn). */
export function channel(c, n) {
  const [slope, middle, width] = [filled(c.length), filled(c.length), filled(c.length)], mean = (n - 1) / 2, sxx = (n * (n * n - 1)) / 12;
  for (let i = n - 1; i < c.length; i++) {
    let sy = 0, sxy = 0, syy = 0;
    const base = c[i];
    for (let k = 0; k < n; k++) { const y = c[i - n + 1 + k] - base; sy += y; sxy += (k - mean) * y; syy += y * y; }
    slope[i] = sxy / sxx;
    middle[i] = base + sy / n + slope[i] * mean;
    width[i] = 2 * Math.sqrt(Math.max(0, (syy - (sy * sy) / n - slope[i] * sxy) / n));
  }
  return { slope, middle, width };
}

/**
 * Vùng cung cầu: nến ngược chiều cuối cùng trước cú phá swing. Vào ở giá mở nến sau khi giá quay về chạm vùng lần đầu.
 * filter(zone, i, side): zone có origin, at (nến phá), swept (đáy nhịp đã quét đáy trước), nearer (đã có vùng gần hơn bị xuyên qua).
 * confirm: chờ nến râu dài rồi nến thuận chiều vượt nó.
 */
export function supplyDemand(x, { filter = () => true, confirm = false }) {
  const out = [];
  for (const s of [1, -1]) {
    let zones = [];
    for (let i = 251; i < x.n; i++) {
      let broken = false;
      const kept = [];
      for (const z of zones) {
        if (s * (x.c[i] - z.far) < 0) { broken = true; continue; }
        if (i - z.at <= 200) kept.push(z);
      }
      zones = kept;
      if (broken) for (const z of zones) z.nearer = true;
      zones = zones.filter((z) => {
        if (!z.hit) {
          if (s * (x.down(i, s) - z.near) > 0) return true;
          if (!filter(z, i, s)) return false;
          if (!confirm) { out.push({ i, side: s, stop: z.stop, target: z.top }); return false; }
          z.hit = i;
        }
        if (z.wick && s * (x.c[i] - x.up(z.wick, s)) > 0) { out.push({ i, side: s, stop: z.stop, target: z.top }); return false; }
        const body = s > 0 ? Math.min(x.o[i], x.c[i]) : Math.max(x.o[i], x.c[i]);
        if (s * (body - x.down(i, s)) > 0.5 * (x.h[i] - x.l[i])) z.wick = i;
        return i - z.hit < 6;
      });
      if (!breaksSwing(x, i, s)) continue;
      for (let j = i - 1; j > i - 25; j--) {
        if (s * (x.c[j] - x.o[j]) >= 0) continue;
        const low = (s > 0 ? x.swing.low : x.swing.high)[i], before = (s > 0 ? x.swing.prevLow : x.swing.prevHigh)[i], swept = s * (low - before) < 0, far = x.down(j, s);
        zones.push({ origin: j, at: i, near: x.up(j, s), far, swept, stop: (swept && s * (low - far) < 0 ? low : far) - s * 0.1 * x.atr[i], top: x.up(i, s) });
        break;
      }
    }
  }
  return out;
}
