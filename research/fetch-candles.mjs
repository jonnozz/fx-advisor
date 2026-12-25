// Tải nến XAUUSDT để backtest. Dùng: node research/fetch-candles.mjs <thư mục đích>
import fs from 'node:fs';
import { LISTED_AT, STREAMS, binance } from '../public/market.js';

const dir = process.argv[2];
if (!dir) throw new Error('Thiếu thư mục đích');
fs.mkdirSync(dir, { recursive: true });
const now = Date.now();
await Promise.all(
  ['5m', '15m', '1h', '4h', '1d'].map(async (interval) => {
    const stream = STREAMS.find((s) => s.name === `kline_${interval}`);
    const rows = [];
    for (let from = LISTED_AT - stream.step; from < now; ) {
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
