// Vùng từ nến thấp nhất nhịp. Video: #123.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'extreme-candle-zone',
  name: 'Vùng từ nến thấp nhất nhịp',
  videos: [123],
  rules: 'Vùng cầu từ đỉnh của nến thấp nhất tới đáy nhịp; giá chạm, bật khỏi vùng rồi hồi lại thì mua. Target ở đỉnh nhịp.',
  signals(x) {
    return x.scan((i, s) => {
      if (!breaksSwing(x, i, s)) return null;
      const j = (s > 0 ? x.swing.lowAt : x.swing.highAt)[i], top = x.up(i, s);
      return j < 0 || s * (top - x.up(j, s)) < x.atr[i] ? null : { limit: x.up(j, s), stop: x.down(j, s) - s * 0.1 * x.atr[i], target: top };
    });
  },
};
