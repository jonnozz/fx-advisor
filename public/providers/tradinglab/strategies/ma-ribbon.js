// EMA8 + MA 13/21/55. Video: #12.
// Giả định thêm vì video không nêu rõ: SMA, stop 2,5 ATR.
import { map, sign } from '../../../backtest/lib.js';

export default {
  id: 'ma-ribbon',
  name: 'EMA8 + MA 13/21/55',
  videos: [12],
  rules: 'MA55 xuống dưới cả EMA8, MA13, MA21 thì mua; lên trên cả ba thì bán.',
  signals(x) {
    const slow = x.sma(55), rest = [x.ema(8), x.sma(13), x.sma(21)], state = map(x.n, (i) => { const k = rest.map((r) => sign(r[i] - slow[i])); return k.every((v) => v === 1) ? 1 : k.every((v) => v === -1) ? -1 : 0; });
    return x.market((i, s) => state[i] === s && state[i - 1] !== s, (i, s) => x.c[i] - s * 2.5 * x.atr[i], { flip: state });
  },
};
