// Chạy cả 5 bộ trên từng khung 5m, 15m, 1h và in bảng markdown cho docs/strategies_trading_lab/03-ket-hop.md.
// Dùng: node research/by-timeframe.mjs <thư mục nến>
import fs from 'node:fs';
import { FRAMES, SYSTEMS, analyse } from '../public/signals.js';

const candles = Object.fromEntries(Object.keys(FRAMES).map((f) => [f, JSON.parse(fs.readFileSync(`${process.argv[2]}/${f}.json`))]));
const net = (t, taker, maker) => t.r - (taker * t.entry + (t.status === 'won' ? maker : taker) * t.exit) / Math.abs(t.entry - t.stop);
const signed = (x) => (x > 0 ? '+' : '') + x.toFixed(2);
const home = new Map(SYSTEMS.map((s) => [s.id, s.frame])), rows = [];
for (const frame of ['5m', '15m', '1h']) {
  for (const s of SYSTEMS) s.frame = frame;
  for (const { system, trades } of analyse(candles).systems) {
    const closed = trades.filter((t) => t.exitTime), fx = closed.map((t) => net(t, 0.00005, 0.00005)), bn = closed.map((t) => net(t, 0.0005, 0.0002));
    const mean = (x) => signed(x.reduce((a, b) => a + b, 0) / x.length), won = fx.filter((r) => r > 0).length;
    rows.push({ id: system.id, home: home.get(system.id) === frame, cells: [frame, closed.length, won, closed.length - won, `${((100 * won) / closed.length).toFixed(1)}%`, mean(fx), mean(bn)] });
  }
}
console.log('| Bộ | Khung | Số lệnh | Thắng | Thua | Tỉ lệ thắng | R mỗi lệnh, phí sàn FX | R mỗi lệnh, phí Binance |\n|---|---|---|---|---|---|---|---|');
for (const r of rows.sort((a, b) => a.id - b.id)) console.log(`| ${[r.id, ...r.cells].map((c) => (r.home ? `**${c}**` : c)).join(' | ')} |`);
