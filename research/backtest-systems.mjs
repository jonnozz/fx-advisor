// Backtest 5 bộ kết hợp bằng chính bộ tính tín hiệu của app, từ lúc niêm yết, rồi ghi thống kê cho bot đọc.
// Dùng: node research/backtest-systems.mjs <thư mục nến> [file lệnh .json]
import fs from 'node:fs';
import { FRAMES, analyse, situation } from '../public/signals.js';

const [dir, dump] = process.argv.slice(2);
const candles = Object.fromEntries(Object.keys(FRAMES).map((f) => [f, JSON.parse(fs.readFileSync(`${dir}/${f}.json`))]));
const FEES = { fx: [0.00005, 0.00005], binance: [0.0005, 0.0002] };
const net = (t, [taker, maker]) => t.r - (taker * t.entry + (t.status === 'won' ? maker : taker) * t.exit) / Math.abs(t.entry - t.stop);
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
const round = (x, d = 2) => Number(x.toFixed(d));

function stats(trades) {
  if (!trades.length) return { trades: 0 };
  const fx = trades.map((t) => net(t, FEES.fx)), bn = trades.map((t) => net(t, FEES.binance));
  let losing = 0, worst = 0;
  for (const r of fx) worst = Math.max(worst, (losing = r > 0 ? 0 : losing + 1));
  return { trades: trades.length, winRate: round((100 * fx.filter((r) => r > 0).length) / fx.length, 1), avgR: round(mean(fx)), avgRBinance: round(mean(bn)), longestLosingStreak: worst };
}

const result = analyse(candles), out = {};
for (const { system, trades } of result.systems) {
  const closed = trades.filter((t) => t.exitTime), by = (f) => closed.filter(f), months = {};
  for (const t of closed) (months[new Date(t.time).toISOString().slice(0, 7)] ??= []).push(t);
  out[system.id] = {
    all: stats(closed), long: stats(by((t) => t.side > 0)), short: stats(by((t) => t.side < 0)),
    ...Object.fromEntries(['withTrend', 'againstTrend', 'sideways'].map((s) => [s, stats(by((t) => situation(t.regime, t.side) === s))])),
    months: Object.fromEntries(Object.entries(months).map(([m, x]) => { const s = stats(x); return [m, [s.trades, s.winRate, s.avgR]]; })),
  };
}
const day = (t) => new Date(t).toISOString().slice(0, 10);
const data = { from: day(candles['1h'][0][0]), to: day(result.time), systems: out };
fs.writeFileSync(new URL('../public/system-stats.js', import.meta.url), `// Tạo bởi research/backtest-systems.mjs, không sửa tay.\nexport const STATS = ${JSON.stringify(data, null, 1)};\n`);
if (dump) fs.writeFileSync(dump, JSON.stringify(result.systems.map((s) => ({ id: s.system.id, trades: s.trades }))));
for (const [id, s] of Object.entries(out)) console.log(`Bộ ${id}`, JSON.stringify(s));
console.log('Hiện tại:', result.regime, 'ADX', round(result.adx, 1));
