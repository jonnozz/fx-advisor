// EMA50/200 + Trend Meter. Video: #18, #23.
// Giả định thêm vì video không nêu rõ: Trend Meter dựng lại từ MACD 8/21/5, RSI13, RSI5, EMA5/11, EMA13/SMA36.
import { trendMeter } from '../../../backtest/lib.js';

export default {
  id: 'trend-meter-atr',
  name: 'EMA50/200 + Trend Meter',
  videos: [18, 23],
  rules: 'EMA50 trên EMA200 và cả 5 thành phần Trend Meter cùng xanh. Stop 2 ATR, target 2R.',
  signals(x) {
    const a = x.ema(50), b = x.ema(200), { all } = trendMeter(x);
    return x.market((i, s) => all[i] === s && all[i - 1] !== s && s * (a[i] - b[i]) > 0, (i, s) => x.c[i] - s * 2 * x.atr[i], { rr: 2 });
  },
};
