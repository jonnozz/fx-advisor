// Smoothed Heikin Ashi pullback. Video: #64.
import { ema, heikinAshi, map, sign } from '../../../backtest/lib.js';

export default {
  id: 'smoothed-ha',
  name: 'Smoothed Heikin Ashi pullback',
  videos: [64],
  rules: 'Smoothed HA vừa đổi màu, giá hồi chạm vùng nến HA rồi đóng thuận chiều. Stop ngoài vùng HA, target 1,5R.',
  signals(x) {
    const [o, h, l, c] = [x.o, x.h, x.l, x.c].map((k) => ema(k, 10)), ha = heikinAshi(o, h, l, c), [O, C] = [ema(ha.O, 10), ema(ha.C, 10)], dir = map(x.n, (i) => sign(C[i] - O[i]));
    let turned = 0;
    const age = map(x.n, (i) => { if (i && dir[i] !== dir[i - 1]) turned = i; return i - turned; });
    return x.market((i, s) => { const near = s > 0 ? Math.max(O[i], C[i]) : Math.min(O[i], C[i]); return dir[i] === s && age[i] >= 2 && age[i] <= 25 && s * (x.down(i, s) - near) <= 0 && s * (x.c[i] - near) > 0 && s * (x.c[i] - x.o[i]) > 0; }, (i, s) => (s > 0 ? Math.min(O[i], C[i], x.l[i]) : Math.max(O[i], C[i], x.h[i])) - s * 0.3 * x.atr[i], { rr: 1.5 });
  },
};
