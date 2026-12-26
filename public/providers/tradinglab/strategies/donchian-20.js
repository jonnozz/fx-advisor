// Phá kênh Donchian 20. Video: #141.
// Giả định thêm vì video không nêu rõ: stop 2 ATR, thoát ở kênh 10 nến.
import { map } from '../../../backtest/lib.js';

export default {
  id: 'donchian-20',
  name: 'Phá kênh Donchian 20',
  videos: [141],
  rules: 'Giá đóng vượt đỉnh 20 nến thì mua, thoát khi đóng dưới đáy 10 nến.',
  signals(x) {
    const hi = x.high(20), lo = x.low(20), h10 = x.high(10), l10 = x.low(10), flip = map(x.n, (i) => (i && x.c[i] > h10[i - 1] ? 1 : i && x.c[i] < l10[i - 1] ? -1 : 0));
    return x.market((i, s) => { const line = s > 0 ? hi : lo; return s * (x.c[i] - line[i - 1]) > 0 && s * (x.c[i - 1] - line[i - 2]) <= 0; }, (i, s) => x.c[i] - s * 2 * x.atr[i], { flip });
  },
};
