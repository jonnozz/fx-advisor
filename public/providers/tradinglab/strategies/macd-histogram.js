// MACD 12/26/9 đổi dấu. Video: #14.
// Giả định thêm vì video không nêu rõ: stop 2,5 ATR.
import { ema, map, sign } from '../../../backtest/lib.js';

export default {
  id: 'macd-histogram',
  name: 'MACD 12/26/9 đổi dấu',
  videos: [14],
  rules: 'Vào khi histogram MACD đổi dấu, thoát khi đổi dấu ngược lại.',
  signals(x) {
    const fast = x.ema(12), slow = x.ema(26), m = map(x.n, (i) => fast[i] - slow[i]), signal = ema(m, 9), side = map(x.n, (i) => sign(m[i] - signal[i]));
    return x.market((i, s) => side[i] === s && side[i - 1] !== s, (i, s) => x.c[i] - s * 2.5 * x.atr[i], { flip: side });
  },
};
