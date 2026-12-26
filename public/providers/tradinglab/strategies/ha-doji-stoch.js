// Heikin Ashi doji + Stochastic. Video: #4.
// Giả định thêm vì video không nêu rõ: Stochastic 14/3 mức 20/80, stop ở đáy 10 nến, target 1,5R.
import { heikinAshi, highest, lowest, map, sma } from '../../../backtest/lib.js';

export default {
  id: 'ha-doji-stoch',
  name: 'Heikin Ashi doji + Stochastic',
  videos: [4],
  rules: 'Stochastic quá bán, nến HA doji rồi hai nến HA mạnh cùng hướng. Target 1,5R.',
  signals(x) {
    const ha = heikinAshi(x.o, x.h, x.l, x.c), hi = x.high(14), lo = x.low(14), k = sma(map(x.n, (i) => (hi[i] > lo[i] ? (100 * (x.c[i] - lo[i])) / (hi[i] - lo[i]) : 50)), 3), min = lowest(k.map((v) => v || 50), 6), max = highest(k.map((v) => v || 50), 6);
    const strong = (i, s) => { const size = ha.H[i] - ha.L[i]; return s * (ha.C[i] - ha.O[i]) > 0.5 * size && s * (ha.O[i] - (s > 0 ? ha.L : ha.H)[i]) <= 0.05 * size; };
    const doji = (i) => Math.abs(ha.C[i] - ha.O[i]) <= 0.25 * (ha.H[i] - ha.L[i]);
    return x.market((i, s) => strong(i, s) && strong(i - 1, s) && doji(i - 2) && (s > 0 ? min[i] < 20 : max[i] > 80), (i, s) => (s > 0 ? x.low(10) : x.high(10))[i], { rr: 1.5 });
  },
};
