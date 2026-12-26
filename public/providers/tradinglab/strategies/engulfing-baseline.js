// Engulfing + baseline. Video: #42.
// Giả định thêm vì video không nêu rõ: baseline là đường giữa 26 nến (Kijun), stop 1 ATR dưới nến.
import { engulfing, map, sign } from '../../../backtest/lib.js';

export default {
  id: 'engulfing-baseline',
  name: 'Engulfing + baseline',
  videos: [42],
  rules: 'Nến nhấn chìm khi baseline cùng hướng, thoát khi baseline đổi hướng.',
  signals(x) {
    const base = map(x.n, (i) => (x.high(26)[i] + x.low(26)[i]) / 2), dir = map(x.n, (i) => sign(x.c[i] - base[i]));
    return x.market((i, s) => engulfing(x, i, s) && dir[i] === s && s * (base[i] - base[i - 5]) >= 0, (i, s) => x.down(i, s) - s * x.atr[i], { flip: dir });
  },
};
