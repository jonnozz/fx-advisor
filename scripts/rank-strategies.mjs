// Backtest lại mọi chiến lược của các kênh trong public/providers trên nến đã lưu ở Firestore rồi ghi bảng xếp hạng vào events/ranking-<mã>.
// GitHub Actions chạy mỗi ngày. Không gọi Binance vì Binance chặn máy chủ của GitHub; nến mới do app bù khi có người mở.
import { api, projectId } from './google.mjs';
import { rank, byProfit, VERDICTS } from '../public/backtest/league.js';
import { loadStrategies } from '../public/providers/index.js';

const root = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;

async function readCandles(symbol, frame) {
  const rows = [];
  let pageToken = '';
  do {
    const page = await api('GET', `${root}/market/${symbol}/kline_${frame}?pageSize=20&pageToken=${encodeURIComponent(pageToken)}`);
    for (const { fields } of page.documents ?? []) rows.push(...JSON.parse(fields.rows.stringValue));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return rows.sort((a, b) => a[0] - b[0]);
}

const strategies = await loadStrategies(), nameOf = (id) => strategies.find((s) => s.id === id).name;
for (const symbol of ['XAUUSDT', 'BTCUSDT']) {
  const frames = ['5m', '15m', '1h', '4h', '1d'], loaded = await Promise.all(frames.map((f) => readCandles(symbol, f)));
  const result = { updated: Date.now(), ...rank(strategies, Object.fromEntries(frames.map((f, i) => [f, loaded[i]]))) };
  await api('PATCH', `${root}/events/ranking-${symbol}`, { fields: { json: { stringValue: JSON.stringify(result) }, updatedAt: { integerValue: String(result.updated) } } });
  const count = (v) => result.rows.filter((r) => r.verdict === v).length;
  console.log(`${symbol}, nến tới ${new Date(result.to).toISOString()}: ${Object.entries(VERDICTS).map(([v, name]) => `${count(v)} ${name}`).join(', ')}`);
  for (const r of result.rows.toSorted(byProfit).filter((q) => ['good', 'watch'].includes(q.verdict))) console.log(`  ${VERDICTS[r.verdict]} | ${nameOf(r.id)} ${r.frame} | ${r.trades} lệnh, thắng ${r.winRate}%, hòa vốn ${r.breakeven}%, lời/lỗ ${r.profitFactor}, hai nửa ${r.halves}`);
  console.log('  theo 3 con thắng nhiều nhất:', JSON.stringify(result.followWinRate), '| theo 3 con lời nhất:', JSON.stringify(result.followProfit));
}
