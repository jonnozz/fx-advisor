// Donchian 96 + LWTI + volume. Video: #56, #57.
import { atr, ema, map, sma } from '../../../backtest/lib.js';

export default {
  id: 'donchian-lwti',
  name: 'Donchian 96 + LWTI + volume',
  videos: [56, 57],
  rules: 'Chạm đỉnh Donchian 96, LWTI cùng hướng, volume trên MA30. Stop giữa kênh, target 2R.',
  signals(x) {
    const hi = x.high(96), lo = x.low(96), a = atr(x.h, x.l, x.c, 25), move = sma(map(x.n, (i) => (i >= 25 ? x.c[i] - x.c[i - 25] : 0)), 25), lwti = ema(map(x.n, (i) => (move[i] || 0) / a[i]), 20), vol = x.volume(30);
    return x.market((i, s) => { const line = s > 0 ? hi : lo; return s * (x.up(i, s) - line[i]) >= 0 && s * (x.up(i - 1, s) - line[i - 1]) < 0 && s * lwti[i] > 0 && x.v[i] > vol[i] && s * (x.c[i] - x.o[i]) > 0; }, (i) => (hi[i] + lo[i]) / 2, { rr: 2 });
  },
};
