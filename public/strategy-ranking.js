// Bảng xếp hạng chiến lược (scripts/rank-strategies.mjs ghi mỗi ngày) kèm tín hiệu hiện tại, dùng cho cả bot lẫn màn hình.
import { loadRanking } from './events.js';
import { loadStrategies } from './providers/index.js';

const LIVE = { new: 'vừa xuất hiện', waiting: 'đang chờ giá về điểm vào', open: 'đang chạy, đã vào từ trước' };
const RISK = { good: 0.5, watch: 0.25 }; // % vốn tối đa mỗi lệnh
const price = (x) => Number(x.toFixed(2));

/** Mỗi dòng: chiến lược, khung, kết quả backtest, signal (null nếu không có lệnh). Chỉ tính tín hiệu cho dòng đạt hoặc theo dõi. */
export async function readRanking(symbol, market) {
  const [{ LIVE_ROWS, VERDICTS, currentTrades }, ranking, strategies] = await Promise.all([import('./backtest/league.js'), loadRanking(symbol), loadStrategies()]);
  if (!ranking) throw new Error('chưa có bảng xếp hạng');
  await market.refresh();
  const candles = Object.fromEntries(await Promise.all(Object.entries(LIVE_ROWS).map(async ([frame, count]) => [frame, (await market.readRows(`kline_${frame}`, count)).rows])));
  // Chiến lược vừa bỏ khỏi code thì có thể vẫn còn trong bảng tới lần chạy sau.
  const byId = new Map(strategies.map((s) => [s.id, s])), known = ranking.rows.filter((r) => byId.has(r.id));
  const usable = known.filter((r) => RISK[r.verdict]), trades = currentTrades(usable.map(({ id, frame }) => ({ strategy: byId.get(id), frame })), candles);
  const rows = known.map((row) => {
    const strategy = byId.get(row.id), { name, videos, rules, provider } = strategy, trade = trades[usable.indexOf(row)];
    return {
      ...row, strategy, provider, name, videos, rules, verdictName: VERDICTS[row.verdict],
      signal: trade ? {
        status: LIVE[trade.status], fresh: trade.status !== 'open', side: trade.side > 0 ? 'long' : 'short', time: trade.time, orderType: trade.limit ? 'limit' : 'market',
        entry: price(trade.entry), stop: price(trade.stop), target: trade.target === undefined ? null : price(trade.target), maxRiskPercent: RISK[row.verdict],
      } : null,
    };
  });
  return { ...ranking, rows };
}
