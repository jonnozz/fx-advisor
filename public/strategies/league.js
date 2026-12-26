// Backtest mọi chiến lược rồi xếp hạng, và tính tín hiệu hiện tại của những chiến lược còn dùng được.
// Chỉ lấy lệnh thuận trend 4H (EMA50/EMA200), giống các bộ tín hiệu của app.
import { STRATEGIES } from './index.js';
import { createContext, simulate } from './lib.js';

const DAY = 86_400_000;
export const FRAMES = { '5m': 300_000, '15m': 900_000, '1h': 3_600_000 };
/** Đạt: lời ở cả hai nửa thời gian, từ 100 lệnh, và mức lời khó do may (t từ 2). Theo dõi: lời ở cả hai nửa nhưng chưa đủ chắc. Lời không đều: tính chung có lời nhưng một nửa thời gian lỗ. */
export const VERDICTS = { good: 'đạt', watch: 'theo dõi', uneven: 'lời không đều', few: 'quá ít lệnh', bad: 'lỗ' };

const sum = (list, f) => list.reduce((total, x) => total + f(x), 0);
const round = (x, digits = 2) => (Number.isFinite(x) ? Number(x.toFixed(digits)) : null);

function measure(trades) {
  const n = trades.length, wins = trades.filter((t) => t.r > 0), gain = sum(wins, (t) => t.r), loss = sum(trades, (t) => (t.r > 0 ? 0 : -t.r)), losses = n - wins.length;
  const mean = (gain - loss) / n, deviation = Math.sqrt(sum(trades, (t) => (t.r - mean) ** 2) / (n - 1)), avgWin = gain / wins.length, avgLoss = loss / losses;
  return { trades: n, winRate: (100 * wins.length) / n, breakeven: (100 * avgLoss) / (avgWin + avgLoss), profitFactor: loss ? gain / loss : gain ? Infinity : 0, t: (mean / deviation) * Math.sqrt(n) };
}
const rounded = (m) => ({ trades: m.trades, winRate: round(m.winRate, 0), breakeven: round(m.breakeven, 0), profitFactor: round(m.profitFactor) });

function verdictOf(all, halves) {
  if (all.trades < 30) return 'few';
  if (!halves.every((h) => h.profitFactor > 1)) return all.profitFactor > 1 ? 'uneven' : 'bad';
  return all.trades >= 100 && all.t >= 2 ? 'good' : 'watch';
}

export const trendOnly = (x) => (i, side) => x.trend4h[i] === side;

/** Mỗi 30 ngày chọn 3 chiến lược đứng đầu 90 ngày trước đó theo pick rồi theo chúng 30 ngày tiếp: thử xem cách "theo con đang thắng" có lời không. */
function followTop(all, pick) {
  // Bỏ khung có dữ liệu muộn hơn hẳn (5m của BTC chỉ từ 12/2025) để thử được trên cả quãng dài.
  const earliest = Math.min(...all.map((r) => r.from)), runs = all.filter((r) => r.from < earliest + 90 * DAY);
  const from = Math.max(...runs.map((r) => r.from)), to = Math.max(...runs.map((r) => r.to)), taken = [];
  for (let at = from + 90 * DAY; at < to; at += 30 * DAY) {
    const best = runs
      .map((run) => ({ run, past: run.trades.filter((t) => t.time >= at - 90 * DAY && t.exitTime <= at) }))
      .filter(({ past }) => past.length >= 10)
      .sort((a, b) => pick(measure(b.past)) - pick(measure(a.past)))
      .slice(0, 3);
    for (const { run } of best) taken.push(...run.trades.filter((t) => t.time >= at && t.time < at + 30 * DAY));
  }
  return rounded(measure(taken));
}

/** candles: { '5m', '15m', '1h', '4h', '1d' }, mỗi khung là nến đã đóng, cũ trước mới sau. */
export function rank(candles) {
  const runs = Object.entries(FRAMES).flatMap(([frame, ms]) => {
    const x = createContext(ms, candles[frame], candles['4h'], candles['1d']), from = x.t[0], to = x.t[x.n - 1] + ms;
    return STRATEGIES.filter((s) => !s.frames || s.frames.includes(frame)).map((strategy) => ({
      strategy, frame, from, to, trades: simulate(x, strategy.signals(x), trendOnly(x)).filter((t) => t.exitTime),
    }));
  });
  const rows = runs.map(({ strategy, frame, from, to, trades }) => {
    const middle = (from + to) / 2, all = measure(trades), halves = [trades.filter((t) => t.time < middle), trades.filter((t) => t.time >= middle)].map(measure);
    return {
      id: strategy.id, frame, verdict: verdictOf(all, halves), from, ...rounded(all),
      halves: halves.map((h) => round(h.profitFactor)), last90Days: rounded(measure(trades.filter((t) => t.time > to - 90 * DAY))),
    };
  });
  const frames = Object.keys(FRAMES).map((frame) => ({ frame, candles: candles[frame].length, from: candles[frame][0][0] }));
  return { to: Math.max(...runs.map((r) => r.to)), frames, rows, followWinRate: followTop(runs, (m) => m.winRate), followProfit: followTop(runs, (m) => (Number.isNaN(m.profitFactor) ? 0 : m.profitFactor)) };
}

const ORDER = ['good', 'watch', 'uneven', 'few', 'bad'];
export const byProfit = (a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict) || (b.profitFactor ?? 0) - (a.profitFactor ?? 0);
export const byWinRate = (a, b) => (a.verdict === 'few') - (b.verdict === 'few') || b.winRate - a.winRate;
export const strategyOf = (id) => STRATEGIES.find((s) => s.id === id);

/** Số nến cần để tính tín hiệu hiện tại giống như khi có toàn bộ lịch sử. */
export const LIVE_ROWS = { '5m': 3000, '15m': 3000, '1h': 3000, '4h': 1500, '1d': 120 };

/** Lệnh hiện tại của từng dòng trong bảng: vừa xuất hiện, đang chờ khớp, đang chạy, hoặc null. */
export function currentTrades(rows, candles) {
  const contexts = {};
  return rows.map(({ id, frame }) => {
    const x = (contexts[frame] ??= createContext(FRAMES[frame], candles[frame], candles['4h'], candles['1d']));
    const last = simulate(x, strategyOf(id).signals(x), trendOnly(x)).at(-1);
    return last && !last.exitTime ? last : null;
  });
}
