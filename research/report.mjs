// Báo cáo backtest chuẩn cho bộ 1–5 bằng đúng code của app. Ghi docs/strategies_trading_lab/04-bao-cao-backtest.md và research/trades.csv.
// Dùng: node research/report.mjs <thư mục nến>
import fs from 'node:fs';
import { FRAMES, SYSTEMS, analyse, situation } from '../public/signals.js';
import { advice } from '../public/signal-watch.js';

const candles = Object.fromEntries(Object.keys(FRAMES).map((f) => [f, JSON.parse(fs.readFileSync(`${process.argv[2]}/${f}.json`)).map((r) => r.map(Number))]));
const SPLIT = Date.UTC(2026, 6, 26), TAKER = 0.0005, MAKER = 0.0002;
const fee = (t) => (TAKER * t.entry + (t.status === 'won' ? MAKER : TAKER) * t.exit) / Math.abs(t.entry - t.stop);
const sum = (x) => x.reduce((a, b) => a + b, 0), mean = (x) => sum(x) / x.length, pct = (x) => `${(100 * x).toFixed(1)}%`, num = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const day = (t) => new Date(t).toISOString().slice(0, 10);

function metrics(trades) {
  if (!trades.length) return null;
  const r = trades.map((t) => t.r - fee(t)), wins = r.filter((x) => x > 0), losses = r.filter((x) => x <= 0);
  let equity = 0, peak = 0, drawdown = 0, losing = 0, streak = 0;
  for (const x of r) { equity += x; peak = Math.max(peak, equity); drawdown = Math.max(drawdown, peak - equity); streak = Math.max(streak, (losing = x > 0 ? 0 : losing + 1)); }
  const sd = Math.sqrt(sum(r.map((x) => (x - mean(r)) ** 2)) / (r.length - 1)), p = wins.length / r.length, z = 1.96, n = r.length;
  const mid = (p + (z * z) / (2 * n)) / (1 + (z * z) / n), half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  const avgWin = mean(wins), avgLoss = -mean(losses);
  return { n, wins: wins.length, winRate: p, low: mid - half, high: mid + half, breakeven: avgLoss / (avgWin + avgLoss), avgWin, avgLoss, profitFactor: sum(wins) / -sum(losses), expectancy: mean(r), total: equity, drawdown, recovery: equity / drawdown, t: mean(r) / (sd / Math.sqrt(n)), streak, hours: mean(trades.map((t) => (t.exitTime - t.time) / 3600e3)), fees: mean(trades.map(fee)) };
}

const systems = analyse(candles).systems.map(({ system, trades }) => ({ system, trades: trades.filter((t) => t.exitTime) }));
const all = systems.map(({ trades }) => metrics(trades));
const ROWS = [
  ['Số lệnh', (m) => m.n], ['Thắng / thua', (m) => `${m.wins} / ${m.n - m.wins}`], ['**Tỉ lệ thắng**', (m) => pct(m.winRate)], ['Khoảng 95% của tỉ lệ thắng', (m) => `${pct(m.low)} – ${pct(m.high)}`],
  ['Tỉ lệ thắng cần để hòa vốn', (m) => pct(m.breakeven)], ['Lời trung bình lệnh thắng (R)', (m) => num(m.avgWin)], ['Lỗ trung bình lệnh thua (R)', (m) => num(m.avgLoss)], ['**Kỳ vọng mỗi lệnh (R)**', (m) => num(m.expectancy)],
  ['**Profit factor**', (m) => num(m.profitFactor)], ['Tổng lời (R)', (m) => num(m.total, 1)], ['**Sụt giảm lớn nhất (R)**', (m) => num(m.drawdown, 1)], ['Tổng lời / sụt giảm', (m) => num(m.recovery, 1)],
  ['t-stat', (m) => num(m.t, 1)], ['Thua liên tiếp dài nhất', (m) => m.streak], ['Giữ lệnh trung bình (giờ)', (m) => num(m.hours, 1)], ['Phí trung bình mỗi lệnh (R)', (m) => num(m.fees)],
];
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const names = systems.map(({ system: s }) => `Bộ ${s.id} (${s.frame})`);
const cell = (trades) => { const m = metrics(trades); return m ? `${pct(m.winRate)}, ${m.expectancy > 0 ? '+' : ''}${num(m.expectancy)}R (${m.n})` : '-'; };
const split = [['Trước 26/07/2026', (t) => t.time < SPLIT], ['Từ 26/07/2026', (t) => t.time >= SPLIT], ['Mua', (t) => t.side > 0], ['Bán', (t) => t.side < 0], ['Thuận trend 4H', (t) => situation(t.regime, t.side) === 'withTrend'], ['Đi ngang', (t) => situation(t.regime, t.side) === 'sideways'], ['Ngược trend 4H', (t) => situation(t.regime, t.side) === 'againstTrend']];
const months = [...new Set(systems.flatMap((s) => s.trades.map((t) => day(t.time).slice(0, 7))))].sort();

// Tài khoản chung: chỉ các lệnh app cho phép, đúng mức rủi ro app gợi ý.
const taken = systems.flatMap(({ system, trades }) => trades.map((t) => ({ ...t, id: system.id, plan: advice(system, situation(t.regime, t.side)) }))).filter((t) => t.plan.alert).sort((a, b) => a.exitTime - b.exitTime);
let capital = 1, top = 1, worst = 0;
for (const t of taken) { capital *= 1 + ((t.r - fee(t)) * t.plan.risk) / 100; top = Math.max(top, capital); worst = Math.max(worst, 1 - capital / top); }
const m = metrics(taken);

fs.writeFileSync(new URL('../docs/strategies_trading_lab/04-bao-cao-backtest.md', import.meta.url), `# Báo cáo backtest

Tạo bởi \`research/report.mjs\`, không sửa tay.

## Điều kiện test

- **Mã và dữ liệu:** XAUUSDT Binance Futures, nến ${day(candles['1h'][0][0])} đến ${day(candles['5m'].at(-1)[0])}.
- **Vào lệnh:** giá mở nến kế tiếp sau khi nến tín hiệu đóng. Mỗi bộ chỉ giữ một lệnh một lúc.
- **Thoát lệnh:** chạm SL hoặc TP; một nến chạm cả hai thì tính thua; quá hạn thì đóng ở giá đóng nến (5m: 48 giờ, 15m: 4 ngày, 1h: 10 ngày).
- **Phí:** Binance taker 0,05% mỗi chiều, chạm TP thì chiều ra 0,02%. **Chưa tính** trượt giá và funding.
- **R:** số tiền rủi ro của một lệnh. Kỳ vọng +0,30R nghĩa là rủi ro 100$ thì trung bình lời 30$.
- **Mọi số dưới đây đã trừ phí.** Lệnh chưa đóng không được tính.

**Cảnh báo:** luật được chọn trên chính dữ liệu này, nên kết quả đẹp hơn thực tế. Kết quả với nhiều lệnh hơn nằm ở mục "Luật SL/TP app đang dùng" trong [03-ket-hop.md](03-ket-hop.md).

## Kết quả từng bộ

${table(['Chỉ số', ...names], ROWS.map(([name, f]) => [name, ...all.map(f)]))}

## Chia nhỏ để kiểm tra

Mỗi ô: tỉ lệ thắng, kỳ vọng mỗi lệnh, (số lệnh).

${table(['', ...names], split.map(([name, f]) => [name, ...systems.map((s) => cell(s.trades.filter(f)))]))}

## Theo tháng

${table(['Tháng', ...names], months.map((x) => [x, ...systems.map((s) => cell(s.trades.filter((t) => day(t.time).startsWith(x))))]))}

## Nếu đánh đúng theo app

Chỉ lấy lệnh app cho báo: bộ 3 rủi ro 1% vốn, bộ 1 và 2 rủi ro 0,5%, đi ngang giảm một nửa, bộ 4 và 5 không vào.

- Số lệnh: ${m.n}, thắng ${pct(m.winRate)}, profit factor ${num(m.profitFactor)}
- Vốn thay đổi: ${capital > 1 ? '+' : ''}${pct(capital - 1)}
- Sụt giảm vốn lớn nhất, tính theo lệnh đã đóng: ${pct(worst)}

Từng lệnh: [research/trades.csv](../../research/trades.csv)

## Cách đọc

- **Tỉ lệ thắng** chỉ có nghĩa khi so với mức hòa vốn của chính bộ đó.
- **Profit factor** là tổng tiền thắng chia tổng tiền thua. Dưới 1 là lỗ.
- **t-stat** dưới khoảng 2 thì khó phân biệt với may rủi. Ở đây còn phải trừ hao vì đã thử hàng nghìn cách ghép.
- **Dưới 100 lệnh** thì mọi con số còn dao động mạnh, xem dòng "Khoảng 95%".
`);
const stamp = (t) => new Date(t).toISOString().slice(0, 16) + 'Z';
fs.writeFileSync(new URL('trades.csv', import.meta.url), ['system,frame,side,signal_time,exit_time,entry,stop,target,exit,result,r_gross,r_net,situation', ...systems.flatMap(({ system, trades }) => trades.map((t) => [system.id, system.frame, t.side > 0 ? 'long' : 'short', stamp(t.time), stamp(t.exitTime), t.entry, num(t.stop), num(t.target), num(t.exit), t.status, num(t.r, 3), num(t.r - fee(t), 3), situation(t.regime, t.side)].join(',')))].join('\n') + '\n');
