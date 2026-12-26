// Trend Meter + Volatility Oscillator. Video: #20.
// Giả định thêm vì video không nêu rõ: Volatility Oscillator là thân nến so với độ lệch chuẩn 100 nến; stop ở swing.
import { map, sma, trendMeter } from '../../../backtest/lib.js';

export default {
  id: 'trend-meter-volatility',
  name: 'Trend Meter + Volatility Oscillator',
  videos: [20],
  rules: 'EMA50 trên EMA200, Trend Meter xanh hết, thân nến vượt độ lệch chuẩn. Thoát khi MACD của Trend Meter đổi màu.',
  signals(x) {
    const a = x.ema(50), b = x.ema(200), { all, macd } = trendMeter(x), body = map(x.n, (i) => x.c[i] - x.o[i]), mean = sma(body, 100), square = sma(body.map((v) => v * v), 100);
    return x.market((i, s) => all[i] === s && s * (a[i] - b[i]) > 0 && s * body[i] > Math.sqrt(square[i] - mean[i] ** 2) && s * (body[i] - body[i - 1]) > 0, (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i], { flip: macd });
  },
};
