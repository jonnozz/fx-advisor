// Tải nến để backtest. Dùng: node research/fetch-candles.mjs <thư mục đích> [XAUUSDT|BTCUSDT]
import fs from 'node:fs';
import { MARKETS, binance } from '../public/market.js';

const [, , dir, symbol = 'XAUUSDT'] = process.argv;
if (!dir) throw new Error('Thiếu thư mục đích');
fs.mkdirSync(dir, { recursive: true });
const now = Date.now();
await Promise.all(
  ['5m', '15m', '1h', '4h', '1d'].map(async (interval) => {
    const stream = MARKETS[symbol].streams.find((s) => s.name === `kline_${interval}`);
    const rows = [];
    for (let from = stream.since + 1; from < now; ) {
      const page = await binance(`${stream.path}&startTime=${from}&limit=1500`);
      const closed = page.filter((r) => stream.closed(r, now)).map(stream.row);
      if (!closed.length) break;
      rows.push(...closed);
      from = closed.at(-1)[0] + 1;
    }
    fs.writeFileSync(`${dir}/${interval}.json`, JSON.stringify(rows));
    console.log(interval, rows.length);
  }),
);
