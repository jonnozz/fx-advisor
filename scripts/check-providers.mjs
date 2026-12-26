// Kiểm tra mọi kênh có đúng interface trong public/providers/provider.js không. Chạy trước khi deploy và trước khi xếp hạng.
// Dùng nến giả lập nên không cần mạng.
import fs from 'node:fs';
import { FRAMES } from '../public/backtest/league.js';
import { createContext } from '../public/backtest/lib.js';
import { PROVIDERS, loadStrategies } from '../public/providers/index.js';

const DAY = 86_400_000, START = Date.UTC(2026, 0, 5), errors = [];

/** Nến ngẫu nhiên nhưng lần nào cũng giống nhau, có lúc trend lúc đi ngang. */
function fakeCandles(ms, count) {
  let seed = 7, price = 3000;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, size = 3000 * 0.0012 * Math.sqrt(ms / 300_000);
  return Array.from({ length: count }, (_, i) => {
    const open = price, drift = Math.sin(i / 90) * 0.25;
    price = Math.max(500, open + (random() + random() + random() - 1.5 + drift) * size);
    return [START + i * ms, open, Math.max(open, price) + random() * size * 0.5, Math.min(open, price) - random() * size * 0.5, price, 100 + random() * 900 * (1 + Math.abs(price - open) / size)];
  });
}
function group(rows, ms) {
  return [...Map.groupBy(rows, (r) => r[0] - (r[0] % ms)).entries()].map(([t, part]) => [t, part[0][1], Math.max(...part.map((r) => r[2])), Math.min(...part.map((r) => r[3])), part.at(-1)[4], part.reduce((v, r) => v + r[5], 0)]);
}

const describe = ({ i, side, limit, stop, target, rr }) => [i, side, limit, stop, target, rr].join();
const SAMPLES = Object.entries(FRAMES).map(([frame, ms]) => {
  const rows = fakeCandles(ms, 3000), h4 = group(rows, 4 * 3600e3), daily = group(rows, DAY);
  const context = (count) => createContext(ms, rows.slice(0, count), h4, daily);
  return { frame, full: context(rows.length), cuts: [1777, 2222, 2851].map((count) => ({ count, x: context(count) })) };
});

function checkSignals(strategy) {
  let total = 0;
  for (const { frame, full, cuts } of SAMPLES) {
    if (strategy.frames && !strategy.frames.includes(frame)) continue;
    const signals = strategy.signals(full);
    total += signals.length;
    for (const q of signals) {
      if (!Number.isInteger(q.i) || q.i < 0 || q.i >= full.n || Math.abs(q.side) !== 1) throw new Error(`${frame}: i hoặc side sai (${describe(q)})`);
      if (q.target === undefined && !q.rr && !q.flip) throw new Error(`${frame}: thiếu cách thoát, cần target, rr hoặc flip`);
    }
    // Cắt bớt nến phía sau mà tín hiệu cũ đổi thì chiến lược đang nhìn trước tương lai.
    for (const { count, x } of cuts) {
      const seen = strategy.signals(x).map(describe).sort().join(';'), expected = signals.filter((q) => q.i < count).map(describe).sort().join(';');
      if (seen !== expected) throw new Error(`${frame}: tín hiệu thay đổi khi có thêm nến, đang dùng dữ liệu tương lai`);
    }
  }
  return total;
}

for (const provider of PROVIDERS) {
  try {
    const strategies = await loadStrategies([provider]), notes = JSON.parse(fs.readFileSync(new URL(provider.notes))), numbers = new Set(notes.map((v) => v.n));
    if (numbers.size !== notes.length) errors.push(`${provider.id}: ghi chú có số video trùng nhau`);
    for (const v of notes) if (!Number.isInteger(v.n) || !v.id || (v.group && !provider.groups[v.group])) errors.push(`${provider.id}: ghi chú video ${v.n} thiếu id hoặc có nhóm lạ`);
    let quiet = 0;
    for (const strategy of strategies) {
      try {
        const missing = strategy.videos.filter((v) => !numbers.has(v));
        if (missing.length) throw new Error(`không có ghi chú cho video ${missing.join(', ')}`);
        if (!checkSignals(strategy)) quiet++;
      } catch (err) {
        errors.push(`${strategy.id}: ${err.message}`);
      }
    }
    console.log(`${provider.name}: ${strategies.length} chiến lược, ${notes.length} video${quiet ? `, ${quiet} chiến lược không có tín hiệu trên nến giả lập` : ''}`);
  } catch (err) {
    errors.push(err.message);
  }
}
if (new Set(PROVIDERS.map((p) => p.id)).size !== PROVIDERS.length) errors.push('Có hai kênh trùng id');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else console.log('Mọi kênh đúng interface.');
