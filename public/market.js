// Lấy dữ liệu XAUUSDT và BTCUSDT từ public API của Binance Futures và lưu phần còn thiếu.
// Dùng chung cho trình duyệt (market-store.js) và lần nạp đầu (scripts/backfill.mjs).

import { archiveRows } from './market-archive.js';

const API = 'https://fapi.binance.com';
const DETAIL_FROM = 1765440300000; // 2025-12-11T08:05Z, lúc XAUUSDT lên sàn
const MIN = 60_000;
const DAY = 1440 * MIN;

export const INTERVALS = {
  '1m': MIN, '3m': 3 * MIN, '5m': 5 * MIN, '15m': 15 * MIN, '30m': 30 * MIN,
  '1h': 60 * MIN, '2h': 120 * MIN, '4h': 240 * MIN, '6h': 360 * MIN, '8h': 480 * MIN, '12h': 720 * MIN,
  '1d': DAY, '3d': 3 * DAY, '1w': 7 * DAY, '1M': 28 * DAY,
};

const OHLC = ['time', 'open', 'high', 'low', 'close'];
const CANDLE = [...OHLC, 'volume', 'quoteVolume', 'trades', 'takerBuyVolume', 'takerBuyQuoteVolume'];

function klineStream(symbol, name, path, symbolParam, interval, withVolume) {
  return {
    name,
    step: INTERVALS[interval],
    fields: withVolume ? CANDLE : OHLC,
    span: 1500 * INTERVALS[interval],
    limit: 1500,
    path: `${path}?${symbolParam}=${symbol}&interval=${interval}`,
    closed: (raw, now) => raw[6] < now,
    row: (raw) => (withVolume ? [0, 1, 2, 3, 4, 5, 7, 8, 9, 10] : [0, 1, 2, 3, 4]).map((i) => Number(raw[i])),
  };
}

/** old(from, end): lấy phần cũ hơn 30 ngày, trả về dòng cùng định dạng. */
function statStream(name, endpoint, fields, old, query) {
  return {
    name,
    step: 5 * MIN,
    fields: ['time', ...fields],
    span: 499 * 5 * MIN,
    limit: 500,
    old,
    path: `/futures/data/${endpoint}?${query}&period=5m`,
    closed: (raw, now) => raw.timestamp + 5 * MIN <= now,
    row: (raw) => [raw.timestamp, ...fields.map((f) => Number(raw[f]))],
  };
}

const RATIO = ['longShortRatio', 'longAccount', 'shortAccount'];
const API_KEEPS = 30 * DAY - 60 * MIN; // /futures/data chỉ giữ 30 ngày
const round4 = (x) => Number(x.toFixed(4));

const oldRatio = (symbol, column) => async (from, end) =>
  (await archiveRows(symbol, from, end))
    .filter((r) => Number(r[column]) > 0)
    .map((r) => {
      const ratio = Number(r[column]);
      return [r.time, round4(ratio), round4(ratio / (1 + ratio)), round4(1 / (1 + ratio))];
    });

const oldOpenInterest = (symbol) => async (from, end) =>
  (await archiveRows(symbol, from, end))
    .filter((r) => Number(r.sum_open_interest) > 0)
    .map((r) => [r.time, Number(r.sum_open_interest), Number(r.sum_open_interest_value)]);

const candles5m = (path, symbol, from, end) => binance(`${path}=${symbol}&interval=5m&startTime=${from}&endTime=${end}&limit=500`);

// Taker và basis suy ra được từ nến 5m nên không cần kho lịch sử.
const oldTaker = (symbol) => async (from, end) =>
  (await candles5m('/fapi/v1/klines?symbol', symbol, from, end)).map((k) => {
    const buy = Number(k[9]);
    const sell = Number((k[5] - buy).toFixed(4));
    return [k[0], sell ? round4(buy / sell) : 0, buy, sell];
  });

const oldBasis = (symbol) => async (from, end) => {
  const [futures, index] = await Promise.all([
    candles5m('/fapi/v1/klines?symbol', symbol, from, end),
    candles5m('/fapi/v1/indexPriceKlines?pair', symbol, from, end),
  ]);
  const indexOpen = new Map(index.map((k) => [k[0], Number(k[1])]));
  return futures
    .filter((k) => indexOpen.has(k[0]))
    .map((k) => {
      const spot = indexOpen.get(k[0]);
      const basis = Number((k[1] - spot).toFixed(8));
      return [k[0], Number(k[1]), spot, basis, round4(basis / spot)];
    });
};

const streamsOf = (symbol, contractType) => [
  ...Object.keys(INTERVALS).map((i) => klineStream(symbol, `kline_${i}`, '/fapi/v1/klines', 'symbol', i, true)),
  klineStream(symbol, 'mark_5m', '/fapi/v1/markPriceKlines', 'symbol', '5m', false),
  klineStream(symbol, 'index_5m', '/fapi/v1/indexPriceKlines', 'pair', '5m', false),
  klineStream(symbol, 'premium_5m', '/fapi/v1/premiumIndexKlines', 'symbol', '5m', false),
  statStream('openInterest_5m', 'openInterestHist', ['sumOpenInterest', 'sumOpenInterestValue'], oldOpenInterest(symbol), `symbol=${symbol}`),
  statStream('topTraderAccounts_5m', 'topLongShortAccountRatio', RATIO, oldRatio(symbol, 'count_toptrader_long_short_ratio'), `symbol=${symbol}`),
  statStream('topTraderPositions_5m', 'topLongShortPositionRatio', RATIO, oldRatio(symbol, 'sum_toptrader_long_short_ratio'), `symbol=${symbol}`),
  statStream('globalAccounts_5m', 'globalLongShortAccountRatio', RATIO, oldRatio(symbol, 'count_long_short_ratio'), `symbol=${symbol}`),
  statStream('takerVolume_5m', 'takerlongshortRatio', ['buySellRatio', 'buyVol', 'sellVol'], oldTaker(symbol), `symbol=${symbol}`),
  statStream('basis_5m', 'basis', ['futuresPrice', 'indexPrice', 'basis', 'basisRate'], oldBasis(symbol), `pair=${symbol}&contractType=${contractType}`),
  {
    name: 'funding',
    step: 60 * MIN,
    fields: ['time', 'fundingRate', 'markPrice'],
    span: 40 * DAY,
    limit: 1000,
    path: `/fapi/v1/fundingRate?symbol=${symbol}`,
    closed: () => true,
    row: (raw) => [raw.fundingTime, Number(raw.fundingRate), Number(raw.markPrice)],
  },
];

/**
 * Nến từ 15m và funding lấy từ lúc mã lên sàn. Nến nhỏ hơn và số liệu 5 phút chỉ lấy từ DETAIL_FROM,
 * vì riêng nến 1m của BTC từ 2019 đã chiếm phần lớn 1 GiB miễn phí của Firestore.
 * Lùi thêm một khoảng vì nến đầu tiên của khung lớn mở trước giờ niêm yết.
 */
function createMarket(symbol, listedAt, contractType) {
  const streams = streamsOf(symbol, contractType).map((s) => {
    const full = s.name === 'funding' || (s.name.startsWith('kline_') && s.step >= 15 * MIN);
    return { ...s, since: (full ? listedAt : Math.max(listedAt, DETAIL_FROM)) - s.step - 1 };
  });
  return { symbol, streams };
}

export const MARKETS = {
  XAUUSDT: createMarket('XAUUSDT', DETAIL_FROM, 'TRADIFI_PERPETUAL'),
  BTCUSDT: createMarket('BTCUSDT', 1567965300000, 'PERPETUAL'), // 2019-09-08T17:55Z
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Bị Binance chặn IP mà vẫn gọi thì lệnh chặn dài thêm, nên nhớ hạn chặn (cả khi tải lại trang) và không gọi cho tới lúc đó.
const BAN_KEY = 'fx-advisor-binance-ban';
let bannedUntil = Number(globalThis.window?.localStorage.getItem(BAN_KEY)) || 0;
export const banLeft = () => Math.max(0, bannedUntil - Date.now());

function rememberBan(until) {
  bannedUntil = Math.max(bannedUntil, until);
  globalThis.window?.localStorage.setItem(BAN_KEY, bannedUntil);
}

/** Số dòng cần xin: Binance tính phí theo limit nên chỉ xin vừa đủ khoảng thời gian còn thiếu. */
export const limitFor = (stream, from, end) => Math.min(stream.limit, Math.ceil((end - from) / stream.step) + 2);

export async function binance(path) {
  for (let attempt = 0; ; attempt++) {
    if (banLeft()) throw new Error(`Binance đang tạm chặn mạng này, còn ${Math.ceil(banLeft() / MIN)} phút`);
    const res = await fetch(API + path);
    if (res.ok) {
      // Giới hạn 2400 weight/phút mỗi IP; gần chạm thì đợi sang phút sau.
      if (Number(res.headers.get('x-mbx-used-weight-1m')) > 1900) await sleep(MIN - (Date.now() % MIN) + 500);
      return res.json();
    }
    if (res.status === 418) {
      const text = await res.text();
      rememberBan(Number(text.match(/until (\d{13})/)?.[1]) || Date.now() + 5 * MIN);
      continue;
    }
    if (attempt === 3 || (res.status < 500 && res.status !== 429)) {
      throw new Error(`Binance ${res.status}: ${(await res.text()).slice(0, 150)}`);
    }
    await sleep(1000 * (Number(res.headers.get('retry-after')) || 2 ** attempt));
  }
}

/** Mỗi document chứa tối đa 1440 khoảng thời gian, để ít lượt đọc/ghi và dưới giới hạn 1 MiB. */
export const chunkSpan = (stream) => 1440 * stream.step;
export const chunkStart = (stream, time) => Math.floor(time / chunkSpan(stream)) * chunkSpan(stream);

async function syncStream(stream, cursor, now, store) {
  if (cursor !== undefined && cursor + stream.step > now) return 0;
  let since = cursor ?? stream.since;
  let from = since + 1;
  let added = 0;

  while (from <= now) {
    const useOld = stream.old && from < now - API_KEEPS;
    const end = Math.min(from + stream.span - 1, useOld ? now - API_KEEPS - 1 : now);
    const page = useOld
      ? await stream.old(from, end)
      : (await binance(`${stream.path}&startTime=${from}&endTime=${end}&limit=${limitFor(stream, from, end)}`))
          .filter((raw) => stream.closed(raw, now))
          .map(stream.row);
    from = end + 1;
    const rows = page
      .filter((r) => r[0] > since)
      .sort((a, b) => a[0] - b[0]);
    if (!rows.length) continue;

    for (const [start, part] of Map.groupBy(rows, (r) => chunkStart(stream, r[0]))) {
      await store.mergeRows(stream.name, start, part);
    }
    since = rows.at(-1)[0];
    await store.setCursor(stream.name, since);
    added += rows.length;
  }
  return added;
}

/** Gộp dòng mới vào dòng đã lưu, trùng thời gian thì lấy bản mới. */
export const mergeByTime = (old, fresh) =>
  [...new Map([...old, ...fresh].map((r) => [r[0], r])).values()].sort((a, b) => a[0] - b[0]);

/**
 * Đọc mốc cuối của từng loại dữ liệu trong store rồi chỉ lấy phần sau mốc đó.
 * market: một mục của MARKETS. store: { getCursors(), mergeRows(stream, start, rows), setCursor(stream, time), setSnapshot(data) }
 */
export async function sync({ symbol, streams }, store, { onProgress = () => {} } = {}) {
  const cursors = await store.getCursors();
  const { serverTime: now } = await binance('/fapi/v1/time');
  const added = {};
  const errors = [];
  const queue = [...streams];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let s; (s = queue.shift()); ) {
        try {
          added[s.name] = await syncStream(s, cursors[s.name], now, store);
          onProgress(s.name, added[s.name]);
        } catch (e) {
          errors.push(new Error(`${s.name}: ${e.message}`));
        }
      }
    }),
  );
  const [ticker, premium, openInterest] = await Promise.all(
    ['/fapi/v1/ticker/24hr', '/fapi/v1/premiumIndex', '/fapi/v1/openInterest'].map((p) => binance(`${p}?symbol=${symbol}`)),
  );
  await store.setSnapshot({ time: now, ticker, premium, openInterest });
  if (errors.length) throw new AggregateError(errors, errors.map((e) => e.message).join('; '));
  return added;
}
