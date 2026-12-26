// Kênh MA20 high/low. Video: #28.
import { breaksSwing, sma } from '../../../backtest/lib.js';

export default {
  id: 'ma20-channel',
  name: 'Kênh MA20 high/low',
  videos: [28],
  rules: 'Giá trên kênh MA20 và đóng cửa vượt swing gần nhất. Stop ở mép kia của kênh, target 1,5R.',
  signals(x) {
    const hi = sma(x.h, 20), lo = sma(x.l, 20);
    return x.market((i, s) => s * (x.c[i] - (s > 0 ? hi : lo)[i]) > 0 && breaksSwing(x, i, s), (i, s) => (s > 0 ? lo : hi)[i], { rr: 1.5 });
  },
};
