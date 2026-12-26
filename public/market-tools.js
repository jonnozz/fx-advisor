// Công cụ để DeepSeek tự đọc dữ liệu đã lưu của mã đang chọn.
import { loadEvents } from './events.js';
import { INDICATOR_FIELDS, indicators } from './indicators.js';
import { INTERVALS } from './market.js';

const MAX_ROWS = 300;
const WARM_UP = 500; // số nến đọc thêm để EMA/RSI/MACD ổn định
const VN_OFFSET = 7 * 3600e3;

const STATS = {
  mark: 'mark_5m', index: 'index_5m', premium: 'premium_5m', openInterest: 'openInterest_5m',
  topTraderAccounts: 'topTraderAccounts_5m', topTraderPositions: 'topTraderPositions_5m',
  globalAccounts: 'globalAccounts_5m', takerVolume: 'takerVolume_5m', basis: 'basis_5m', funding: 'funding',
};

const range = {
  count: { type: 'integer', description: `Số dòng cần lấy, tối đa ${MAX_ROWS}, mặc định 50` },
  end: { type: 'string', description: 'Lấy các dòng tới thời điểm này, giờ Việt Nam, dạng 2026-12-25T10:00. Bỏ trống = mới nhất' },
};
const tool = (name, description, properties, required) => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required } },
});

const BTC_MOVES = 'Lịch Fed (FOMC), CPI, việc làm Mỹ (NFP), BOJ, ECB từ 12/2025 kèm kết quả so với dự báo. Không có lý do biến động của BTC. Dữ liệu nhập tay tới ngày updated, không phải tin trực tiếp.';

/** Tín hiệu và lý do các ngày chạy mạnh chỉ có cho vàng. */
export const toolsFor = (symbol) => [
  tool('get_candles', `Nến ${symbol} đã đóng (giá, volume), kèm indicator nếu cần: MA, EMA, Bollinger, RSI, MACD, KDJ, ATR, Williams %R, volume MA. Khoảng thời gian dài thì dùng khung lớn.`, {
    interval: { type: 'string', enum: Object.keys(INTERVALS) },
    ...range,
    indicators: { type: 'boolean', description: 'Kèm indicator, mặc định false' },
  }, ['interval']),
  tool('get_stats', `Số liệu phái sinh ${symbol} mỗi 5 phút: giá mark/index/premium, open interest, tỷ lệ long/short, taker mua/bán, basis; riêng funding theo từng kỳ.`, {
    type: { type: 'string', enum: Object.keys(STATS) },
    ...range,
    every: { type: 'integer', description: 'Chỉ lấy 1 dòng mỗi n dòng để xem khoảng dài hơn, vd. 12 = mỗi giờ. Mặc định 1' },
  }, ['type']),
  ...(symbol === 'XAUUSDT' ? [tool('get_signals', 'Kiểu thị trường hiện tại (trend tăng, trend giảm, đi ngang) và tín hiệu của 5 bộ kết hợp: giá vào, stop, target, bộ lọc đang đạt/thiếu, kết quả backtest. Luôn gọi khi được hỏi nên mua/bán, có tín hiệu không, hay nên dùng chiến lược nào.', {}, [])] : []),
  tool('read_strategies', 'Tra ghi chú 165 video chiến lược TradingLab. Dùng ít nhất một tham số.', {
    videos: { type: 'array', items: { type: 'integer' }, description: 'Số video, tối đa 6; trả về luật đầy đủ' },
    group: { type: 'string', enum: [...'ABCDEFGHIJKL'], description: 'A quét thanh khoản+FVG, B AMD/phiên, C supply/demand, D FVG/Fibonacci, E phá giả, F thuận trend bằng indicator, G đảo chiều, H breakout, I volume profile, J bộ lọc, K quản lý vốn, L không dùng cho vàng; trả về danh sách rút gọn' },
    keyword: { type: 'string', description: 'Từ khóa, vd. supertrend; trả về danh sách rút gọn' },
  }, []),
  tool('get_events', symbol !== 'XAUUSDT' ? BTC_MOVES : 'Lịch Fed (FOMC), CPI, việc làm Mỹ (NFP), BOJ, ECB kèm kết quả so với dự báo, và lý do những ngày vàng chạy mạnh nhất từ 12/2025. Gọi khi hỏi vì sao giá chạy, tin tức, lãi suất, địa chính trị, hoặc sắp có tin gì. Dữ liệu nhập tay tới ngày updated, không phải tin trực tiếp.', {
    from: { type: 'string', description: 'Ngày đầu, vd. 2026-06-01' },
    to: { type: 'string', description: 'Ngày cuối, vd. 2026-06-30' },
  }, []),
  tool('get_snapshot', `Giá đang chạy (livePrice, ưu tiên dùng), thay đổi 24h, funding hiện tại và open interest hiện tại của ${symbol}.`, {}, []),
];

const vnTime = (ms) => new Date(ms + VN_OFFSET).toISOString().slice(0, 16);
const clamp = (v, fallback, max) => Math.min(Math.max(Math.trunc(v) || fallback, 1), max);

function parseEnd(end) {
  if (!end) return undefined;
  const text = String(end).slice(0, 16);
  const ms = Date.parse(`${text.length === 10 ? `${text}T23:59` : text}:00+07:00`);
  if (Number.isNaN(ms)) throw new Error('end không đúng dạng 2026-12-25T10:00');
  return ms;
}

const toCsv = (fields, rows) =>
  rows.length
    ? [fields.join(','), ...rows.map(([t, ...rest]) => [vnTime(t), ...rest].join(','))].join('\n')
    : 'Không có dữ liệu trong khoảng này.';

let strategies;
const loadStrategies = () =>
  (strategies ??= fetch('strategies.json').then((r) => {
    if (r.ok) return r.json();
    strategies = undefined;
    throw new Error('không tải được ghi chú chiến lược');
  }));

/** getLivePrice(): giá đang chạy qua socket, null nếu mất kết nối. getSignals(): bản tóm tắt tín hiệu. */
export function createToolRunner(symbol, market, getLivePrice, getSignals) {
  const tools = {
    async get_signals() {
      if (symbol !== 'XAUUSDT') throw new Error(`chưa có tín hiệu cho ${symbol}`);
      return JSON.stringify(await getSignals());
    },
    async read_strategies({ videos, group, keyword }) {
      const all = await loadStrategies();
      if (videos?.length) return JSON.stringify(all.filter((s) => videos.slice(0, 6).includes(s.n)));
      const word = keyword?.toLowerCase();
      if (!group && !word) throw new Error('cần videos, group hoặc keyword');
      const found = all.filter((s) => (!group || s.group === group) && (!word || JSON.stringify(s).toLowerCase().includes(word)));
      return JSON.stringify(found.slice(0, 40).map(({ n, name, group: g, timeframe, summary }) => ({ n, name, group: g, timeframe, summary })));
    },
    async get_events({ from = '', to = '9999' }) {
      const { updated, events, moves } = await loadEvents(), inside = (d) => d >= from && d <= to;
      return JSON.stringify({ updated, events: events.filter((e) => inside(e.time.slice(0, 10))).map((e) => ({ ...e, time: vnTime(Date.parse(e.time)) })), ...(symbol === 'XAUUSDT' && { moves: moves.filter((m) => inside(m.date)) }) });
    },
    async get_candles({ interval, count, end, indicators: withIndicators }) {
      if (!Object.hasOwn(INTERVALS, interval)) throw new Error('interval không hợp lệ');
      const n = clamp(count, 50, MAX_ROWS);
      const { fields, rows } = await market.readRows(`kline_${interval}`, n + (withIndicators ? WARM_UP : 0), parseEnd(end));
      if (!withIndicators) return toCsv(fields, rows);
      const extra = indicators(rows);
      return toCsv([...fields, ...INDICATOR_FIELDS], rows.map((r, i) => [...r, ...extra[i]]).slice(-n));
    },
    async get_stats({ type, count, end, every }) {
      if (!Object.hasOwn(STATS, type)) throw new Error('type không hợp lệ');
      const step = clamp(every, 1, 288);
      const { fields, rows } = await market.readRows(STATS[type], clamp(count, 50, MAX_ROWS) * step, parseEnd(end));
      return toCsv(fields, rows.filter((_, i) => (rows.length - 1 - i) % step === 0));
    },
    async get_snapshot() {
      const { time, ...data } = await market.refresh();
      const live = getLivePrice();
      return JSON.stringify({
        ...(live && { livePrice: live.price, livePriceTime: vnTime(live.time) }),
        time: vnTime(time),
        ...data,
      });
    },
  };

  /** Lỗi được trả về dạng chữ để bot biết mà nói lại, không làm hỏng cuộc chat. */
  return async (name, args) => {
    try {
      if (!Object.hasOwn(tools, name)) throw new Error('không có công cụ này');
      await market.refresh();
      return await tools[name](JSON.parse(args || '{}'));
    } catch (err) {
      console.error(err);
      return `Lỗi đọc dữ liệu: ${err.message}`;
    }
  };
}
