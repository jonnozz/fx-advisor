// SSL Channel + CMF + EMA200. Video: #21.
import { map, sma } from '../../../backtest/lib.js';

export default {
  id: 'ssl-cmf',
  name: 'SSL Channel + CMF + EMA200',
  videos: [21],
  rules: 'SSL 20 đổi hướng, Chaikin Money Flow cùng phía, giá đúng phía EMA200. Thoát khi SSL đổi hướng.',
  signals(x) {
    const e = x.ema(200), hi = sma(x.h, 20), lo = sma(x.l, 20), dir = new Float64Array(x.n), flow = sma(map(x.n, (i) => (x.h[i] > x.l[i] ? ((2 * x.c[i] - x.l[i] - x.h[i]) / (x.h[i] - x.l[i])) * x.v[i] : 0)), 20);
    for (let i = 0; i < x.n; i++) dir[i] = x.c[i] > hi[i] ? 1 : x.c[i] < lo[i] ? -1 : i ? dir[i - 1] : 0;
    return x.market((i, s) => dir[i] === s && dir[i - 1] === -s && s * flow[i] > 0 && s * (x.c[i] - e[i]) > 0, (i, s) => (s > 0 ? x.low(10)[i] : x.high(10)[i]), { flip: dir });
  },
};
