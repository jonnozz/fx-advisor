// Binance không có API trả indicator (web của họ tự tính từ nến), nên tính từ nến khi cần, không lưu.
export const INDICATOR_FIELDS = [
  'ma7', 'ma25', 'ma99', 'ema7', 'ema25', 'ema99', 'bollUp', 'bollMid', 'bollLow',
  'rsi6', 'rsi12', 'rsi24', 'macdDif', 'macdDea', 'macdHist', 'k', 'd', 'j', 'atr14', 'wr14', 'volMa5', 'volMa10',
];

const sma = (v, n) => {
  let sum = 0;
  return v.map((x, i) => {
    sum += x - (i >= n ? v[i - n] : 0);
    return i >= n - 1 ? sum / n : null;
  });
};

const ema = (v, n) => {
  let prev;
  return v.map((x) => (prev = prev === undefined ? x : prev + (2 / (n + 1)) * (x - prev)));
};

// Làm mượt kiểu Wilder, dùng cho RSI và ATR.
const wilder = (v, n) => {
  let prev;
  return v.map((x) => (prev = prev === undefined ? x : prev + (x - prev) / n));
};

const rsi = (close, n) => {
  const diff = close.map((c, i) => (i ? c - close[i - 1] : 0));
  const up = wilder(diff.map((d) => Math.max(d, 0)), n);
  const all = wilder(diff.map(Math.abs), n);
  return close.map((_, i) => (i < n ? null : all[i] ? (100 * up[i]) / all[i] : 50));
};

const windowed = (v, n, fn) => v.map((_, i) => fn(...v.slice(Math.max(0, i - n + 1), i + 1)));

/** rows: [openTime, open, high, low, close, volume, ...]. Trả về mảng cùng độ dài, cột theo INDICATOR_FIELDS. */
export function indicators(rows) {
  const [high, low, close, vol] = [2, 3, 4, 5].map((c) => rows.map((r) => r[c]));

  const mid = sma(close, 20);
  const dev = close.map((_, i) =>
    mid[i] === null ? null : Math.sqrt(close.slice(i - 19, i + 1).reduce((s, c) => s + (c - mid[i]) ** 2, 0) / 20),
  );
  const band = (k) => mid.map((m, i) => (m === null ? null : m + k * dev[i]));

  const [e12, e26] = [ema(close, 12), ema(close, 26)];
  const dif = e12.map((e, i) => e - e26[i]);
  const dea = ema(dif, 9);

  const [hh9, ll9] = [windowed(high, 9, Math.max), windowed(low, 9, Math.min)];
  let [k, d] = [50, 50];
  const kdj = close.map((c, i) => {
    const rsv = hh9[i] === ll9[i] ? 50 : (100 * (c - ll9[i])) / (hh9[i] - ll9[i]);
    k = (2 * k + rsv) / 3;
    d = (2 * d + k) / 3;
    return [k, d, 3 * k - 2 * d];
  });

  const tr = rows.map((_, i) =>
    i ? Math.max(high[i] - low[i], Math.abs(high[i] - close[i - 1]), Math.abs(low[i] - close[i - 1])) : high[i] - low[i],
  );
  const atr = wilder(tr, 14).map((x, i) => (i < 13 ? null : x));

  const [hh14, ll14] = [windowed(high, 14, Math.max), windowed(low, 14, Math.min)];
  const wr = close.map((c, i) =>
    i < 13 ? null : hh14[i] === ll14[i] ? -50 : (-100 * (hh14[i] - c)) / (hh14[i] - ll14[i]),
  );

  const columns = [
    sma(close, 7), sma(close, 25), sma(close, 99), ema(close, 7), ema(close, 25), ema(close, 99),
    band(2), mid, band(-2), rsi(close, 6), rsi(close, 12), rsi(close, 24),
    dif, dea, dif.map((x, i) => x - dea[i]),
    kdj.map((x) => x[0]), kdj.map((x) => x[1]), kdj.map((x) => x[2]), atr, wr, sma(vol, 5), sma(vol, 10),
  ];
  return rows.map((_, i) => columns.map((c) => (c[i] === null ? null : Number(c[i].toFixed(3)))));
}
