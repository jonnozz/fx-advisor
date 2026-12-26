// EMA200 + VPN + RSI phá đỉnh. Video: #15.
// Giả định thêm vì video không nêu rõ: thay trendline trên RSI bằng đỉnh 10 nến; VPN là volume nến tăng trừ nến giảm trong 30 nến.
import { highest, lowest, map, sma } from '../../../backtest/lib.js';

export default {
  id: 'rsi-break-vpn',
  name: 'EMA200 + VPN + RSI phá đỉnh',
  videos: [15],
  rules: 'Giá trên EMA200, volume mua bán đổi từ âm sang dương, RSI9 vượt đỉnh 10 nến của nó. Stop ở swing, target 2R.',
  signals(x) {
    const e = x.ema(200), r = x.rsi(9), top = highest(r, 10), bottom = lowest(r, 10), flow = sma(map(x.n, (i) => { const move = i ? (x.h[i] + x.l[i] + x.c[i] - x.h[i - 1] - x.l[i - 1] - x.c[i - 1]) / 3 : 0; return move > 0.1 * x.atr[i] ? x.v[i] : move < -0.1 * x.atr[i] ? -x.v[i] : 0; }), 30);
    const turned = (i, s) => { for (let k = i; k > i - 6; k--) if (s * flow[k] > 0 && s * flow[k - 1] <= 0) return true; return false; };
    return x.market((i, s) => s * (x.c[i] - e[i]) > 0 && s * flow[i] > 0 && turned(i, s) && s * (r[i] - (s > 0 ? top : bottom)[i - 1]) > 0, (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i], { rr: 2 });
  },
};
