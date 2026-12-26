// EMA50/200 + Pivot Point Supertrend. Video: #16.
// Giả định thêm vì video không nêu rõ: pivot 2, ATR 10, hệ số 3.
import { atr, map, sign, supertrend, swings } from '../../../backtest/lib.js';

export default {
  id: 'pivot-supertrend',
  name: 'EMA50/200 + Pivot Point Supertrend',
  videos: [16],
  rules: 'Giá đúng phía EMA50 và EMA200, Pivot Supertrend đổi màu. Stop và thoát ở EMA50.',
  signals(x) {
    const a = x.ema(50), b = x.ema(200), sw = swings(x.h, x.l, 2), mid = new Float64Array(x.n);
    for (let i = 0; i < x.n; i++) {
      const last = i ? mid[i - 1] : x.c[0], fresh = i && sw.highAt[i] !== sw.highAt[i - 1] ? sw.high[i] : i && sw.lowAt[i] !== sw.lowAt[i - 1] ? sw.low[i] : null;
      mid[i] = fresh === null ? last : (2 * last + fresh) / 3;
    }
    const st = supertrend(x.h, x.l, x.c, atr(x.h, x.l, x.c, 10), 3, mid), side = map(x.n, (i) => sign(x.c[i] - a[i]));
    return x.market((i, s) => st.dir[i] === s && st.dir[i - 1] !== s && s * (x.c[i] - a[i]) > 0 && s * (x.c[i] - b[i]) > 0, (i, s) => a[i] - s * 0.1 * x.atr[i], { flip: side });
  },
};
