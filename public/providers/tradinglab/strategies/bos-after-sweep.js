// Phá cấu trúc hợp lệ sau cú quét. Video: #115, #160.
// Giả định thêm vì video không nêu rõ: target 1,5R.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'bos-after-sweep',
  name: 'Phá cấu trúc hợp lệ sau cú quét',
  videos: [115, 160],
  rules: 'Đáy gần nhất đã quét đáy trước đó, rồi nến đóng trên đỉnh. Stop dưới đáy cú quét, target 1,5R.',
  signals(x) {
    const low = (i, s) => (s > 0 ? x.swing.low : x.swing.high)[i], before = (i, s) => (s > 0 ? x.swing.prevLow : x.swing.prevHigh)[i];
    return x.market((i, s) => breaksSwing(x, i, s) && s * (low(i, s) - before(i, s)) < 0, (i, s) => low(i, s) - s * 0.1 * x.atr[i], { rr: 1.5 });
  },
};
