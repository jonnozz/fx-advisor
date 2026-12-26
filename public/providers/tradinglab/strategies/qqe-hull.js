// QQE + Hull 180 + Volume Oscillator. Video: #22.
// Giả định thêm vì video không nêu rõ: QQE gần đúng bằng RSI6 làm mượt 5, ngưỡng 5.
import { ema, map, sign, wma } from '../../../backtest/lib.js';

export default {
  id: 'qqe-hull',
  name: 'QQE + Hull 180 + Volume Oscillator',
  videos: [22],
  rules: 'RSI làm mượt vượt 50, Hull cùng hướng và giá đúng phía, volume tăng. Target 1,5R.',
  signals(x) {
    const q = ema(x.rsi(6), 5), k = 180, a = wma(x.c, k / 2), b = wma(x.c, k), hull = wma(map(x.n, (i) => 2 * a[i] - b[i] || x.c[i]), Math.round(Math.sqrt(k))), v5 = ema(x.v, 5), v10 = ema(x.v, 10);
    const state = map(x.n, (i) => { const s = sign(q[i] - 50); return i > 200 && Math.abs(q[i] - 50) > 5 && s * (hull[i] - hull[i - 2]) > 0 && s * (x.c[i] - hull[i]) > 0 && v5[i] > v10[i] ? s : 0; });
    return x.market((i, s) => state[i] === s && state[i - 1] === 0, (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i], { rr: 1.5 });
  },
};
