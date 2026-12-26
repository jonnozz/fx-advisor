// Công cụ để DeepSeek tự đọc dữ liệu đã lưu của mã đang chọn.
import { loadEvents, loadMacro, loadNews, loadWeeks } from './events.js';
import { INDICATOR_FIELDS, indicators } from './indicators.js';
import { INTERVALS, binance } from './market.js';
import { PROVIDERS, loadNotes, providerOf } from './providers/index.js';
import { readRanking } from './strategy-ranking.js';

const MAX_ROWS = 300;
const NO_MARKET = new Set(['get_events', 'get_news', 'get_macro', 'read_strategies']); // không cần nến mới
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

const PROVIDER = { type: 'string', enum: PROVIDERS.map((p) => p.id), description: `Kênh: ${PROVIDERS.map((p) => `${p.id} là ${p.name}`).join(', ')}. Bỏ trống = mọi kênh` };
const BTC_MOVES = 'Lịch Fed (FOMC), CPI, việc làm Mỹ (NFP), BOJ, ECB từ 12/2025 kèm kết quả so với dự báo. Có dự báo của tin sắp ra trong tuần. updated là lúc cập nhật gần nhất.';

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
  tool('get_strategy_ranking', `Bảng xếp hạng ${symbol}: mỗi chiến lược lấy từ video của một kênh dạy trade (provider) là một đoạn code, được backtest lại mỗi ngày sau phí Binance. Trả về tỉ lệ thắng, tỉ lệ cần để hòa vốn, profitFactor (kiếm về bao nhiêu cho mỗi 1 đồng lỗ), 90 ngày gần nhất và signal đang có ngay lúc này. Luôn gọi khi được hỏi nên mua/bán, vào lệnh gì, chiến lược nào đang tốt.`, {
    sort: { type: 'string', enum: ['profit', 'winRate'], description: 'Mặc định profit' },
    provider: PROVIDER,
    keyword: { type: 'string', description: 'Lọc theo tên hoặc số video, vd. supertrend hoặc #21. Dùng khi hỏi về một chiến lược cụ thể' },
  }, []),
  tool('read_strategies', 'Tra ghi chú video của các kênh dạy trade. Cần videos, group hoặc keyword.', {
    provider: PROVIDER,
    videos: { type: 'array', items: { type: 'integer' }, description: 'Số video, tối đa 6; trả về luật đầy đủ' },
    group: { type: 'string', enum: [...new Set(PROVIDERS.flatMap((p) => Object.keys(p.groups)))], description: `${PROVIDERS.map((p) => `Nhóm của ${p.name}: ${Object.entries(p.groups).map(([k, v]) => `${k} ${v}`).join(', ')}`).join('. ')}; trả về danh sách rút gọn` },
    keyword: { type: 'string', description: 'Từ khóa, vd. supertrend; trả về danh sách rút gọn' },
  }, []),
  tool('get_events', symbol !== 'XAUUSDT' ? BTC_MOVES : 'Lịch Fed (FOMC), CPI, việc làm Mỹ (NFP), BOJ, ECB kèm kết quả so với dự báo, dự báo của tin sắp ra trong tuần, otherEvents là mọi tin khác của các nước trong tuần (chỉ có dự báo và kỳ trước, kết quả thì xem get_macro hoặc get_news), và lý do những ngày vàng chạy mạnh nhất từ 12/2025 tới 25/12/2026. Gọi khi hỏi lịch tin, lãi suất, lạm phát, sắp có tin gì, vì sao giá chạy. updated là lúc cập nhật gần nhất.', {
    from: { type: 'string', description: 'Ngày đầu, vd. 2026-06-01' },
    to: { type: 'string', description: 'Ngày cuối, vd. 2026-06-30' },
  }, []),
  tool('get_macro', 'Bối cảnh vĩ mô: lợi suất thực và trái phiếu Mỹ, USD, lạm phát (CPI, PCE, PPI), việc làm, GDP, bán lẻ, lãi suất, VIX (FRED); vị thế quỹ đầu cơ vàng; và giá đang chạy của bạc, dầu, chứng khoán Mỹ, đồng, EUR/USD, USD/JPY, BTC, vàng. Gọi khi tư vấn vào lệnh hoặc hỏi vì sao giá chạy.', {}, []),
  tool('get_news', 'Tin tức từ hơn 20 nguồn, chia theo chủ đề: vàng, quỹ và ngân hàng trung ương mua vàng, Fed, lạm phát và việc làm, USD và trái phiếu, ngân hàng trung ương khác, Trung Đông, Nga Ukraine, thương mại và Trung Quốc, dầu, crypto, thị trường, thế giới. Không có keyword thì trả tin mới nhất của từng chủ đề. Gọi khi hỏi vì sao giá đang chạy, tin nóng, chiến tranh, phát biểu của Trump hay Fed, hoặc cần bối cảnh trước khi tư vấn. Lưu trữ từ 24/12/2026.', {
    from: { type: 'string', description: 'Ngày đầu, vd. 2026-12-25. Bỏ trống = 2 ngày gần nhất' },
    to: { type: 'string', description: 'Ngày cuối. Bỏ trống = bây giờ' },
    keyword: { type: 'string', description: 'Lọc theo từ tiếng Anh, nhiều từ cách nhau bằng dấu phẩy, vd. gold,iran,fed' },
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

/** getLivePrice(): giá đang chạy qua socket, null nếu mất kết nối. getSignals(): bản tóm tắt tín hiệu. */
export function createToolRunner(symbol, market, getLivePrice, getSignals) {
  const tools = {
    async get_signals() {
      if (symbol !== 'XAUUSDT') throw new Error(`chưa có tín hiệu cho ${symbol}`);
      return JSON.stringify(await getSignals());
    },
    async get_strategy_ranking({ sort, provider, keyword }) {
      const { byProfit, byWinRate } = await import('./backtest/league.js'), { rows: all, updated, to, followWinRate, followProfit } = await readRanking(symbol, market);
      const rows = all.filter((r) => !provider || r.provider.id === provider);
      const word = keyword?.trim().toLowerCase(), video = Number(word?.match(/^#?(\d+)$/)?.[1]);
      const found = rows.filter((r) => !word || (video ? r.videos.includes(video) : `${r.id} ${r.name}`.toLowerCase().includes(word))).sort(sort === 'winRate' ? byWinRate : byProfit);
      const show = ({ id, verdict, from, signal, strategy, provider: source, ...r }) => ({ provider: source.name, ...r, since: vnTime(from).slice(0, 10), signal: signal && { ...signal, time: vnTime(signal.time) } });
      return JSON.stringify({
        updated: vnTime(updated), dataTo: vnTime(to), counts: Object.fromEntries(Map.groupBy(rows, (r) => r.verdictName).entries().map(([k, v]) => [k, v.length])),
        signalsNow: rows.filter((r) => r.signal?.fresh).sort(byProfit).map(show), ranking: found.slice(0, 12).map(show),
        allProvidersFollowing3HighestWinRate: followWinRate, allProvidersFollowing3MostProfitable: followProfit,
      });
    },
    async read_strategies({ provider, videos, group, keyword }) {
      const sources = provider ? [providerOf(provider)] : PROVIDERS;
      if (!sources[0]) throw new Error('không có kênh này');
      const all = (await Promise.all(sources.map(async (p) => (await loadNotes(p)).map((v) => ({ provider: p.name, ...v }))))).flat();
      if (videos?.length) return JSON.stringify(all.filter((s) => videos.slice(0, 6).includes(s.n)));
      const word = keyword?.toLowerCase();
      if (!group && !word) throw new Error('cần videos, group hoặc keyword');
      const found = all.filter((s) => (!group || s.group === group) && (!word || JSON.stringify(s).toLowerCase().includes(word)));
      return JSON.stringify(found.slice(0, 40).map(({ provider: source, n, name, group: g, timeframe, summary }) => ({ provider: source, n, name, group: g, timeframe, summary })));
    },
    async get_macro() {
      const symbols = { XAGUSDT: 'Bạc', CLUSDT: 'Dầu WTI', BZUSDT: 'Dầu Brent', SPYUSDT: 'S&P 500 (SPY)', QQQUSDT: 'Nasdaq (QQQ)', COPPERUSDT: 'Đồng', GDXUSDT: 'Cổ phiếu mỏ vàng (GDX)', EURUSDUSDC: 'EUR/USD', USDJPYUSDC: 'USD/JPY', BTCUSDT: 'BTC', XAUUSDT: 'Vàng' };
      const [macro, ...live] = await Promise.all([
        loadMacro().catch((err) => (console.error(err), null)),
        ...Object.entries(symbols).map(([s, name]) => binance(`/fapi/v1/ticker/24hr?symbol=${s}`).then((t) => ({ name, price: t.lastPrice, change24hPercent: Number(t.priceChangePercent) }), () => null)),
      ]);
      return JSON.stringify({ livePrices: live.filter(Boolean), ...macro });
    },
    async get_events({ from = '', to = '9999' }) {
      const { updated, events, moves } = await loadEvents(), inside = (d) => d >= from && d <= to;
      const start = from ? Date.parse(from) : Date.now() - 3 * 86_400_000, end = to === '9999' ? Date.now() + 8 * 86_400_000 : Date.parse(to) + 86_400_000;
      const others = (await loadWeeks(start, end)).filter((e) => e.impact !== 'Low' || ['USD', 'CNY'].includes(e.country)).slice(-120).map((e) => ({ ...e, time: vnTime(Date.parse(e.time)) }));
      return JSON.stringify({ updated, otherEvents: others, events: events.filter((e) => inside(e.time.slice(0, 10))).map((e) => ({ ...e, time: vnTime(Date.parse(e.time)) })), ...(symbol === 'XAUUSDT' && { moves: moves.filter((m) => inside(m.date)) }) });
    },
    async get_news({ from, to, keyword }) {
      const end = to ? parseEnd(to) : Date.now(), start = from ? parseEnd(`${String(from).slice(0, 10)}T00:00`) : end - 2 * 86_400_000;
      const words = (keyword ?? '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
      const found = (await loadNews(start, end)).filter((n) => !words.length || words.some((w) => `${n.title} ${n.summary}`.toLowerCase().includes(w)));
      const perTopic = new Map(), picked = words.length ? found.slice(0, 60) : found.filter((n) => { const k = perTopic.get(n.topic) ?? 0; perTopic.set(n.topic, k + 1); return k < 7; });
      return JSON.stringify({ total: found.length, news: picked.map((n) => ({ ...n, time: vnTime(n.time) })) });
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
      if (!NO_MARKET.has(name)) await market.refresh();
      return await tools[name](JSON.parse(args || '{}'));
    } catch (err) {
      console.error(err);
      return `Lỗi đọc dữ liệu: ${err.message}`;
    }
  };
}
