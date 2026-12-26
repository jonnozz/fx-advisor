// UT Bot trên Heikin Ashi. Video: #66.
// Giả định thêm vì video không nêu rõ: bỏ regression candles.
import { atr, heikinAshi, trailing } from '../../../backtest/lib.js';

export default {
  id: 'ut-bot',
  name: 'UT Bot trên Heikin Ashi',
  videos: [66],
  rules: 'UT Bot (key 2, ATR 1) đổi hướng trên nến Heikin Ashi, thoát khi đổi ngược lại.',
  signals(x) {
    const ha = heikinAshi(x.o, x.h, x.l, x.c), t = trailing(ha.C, atr(x.h, x.l, x.c, 1), 2);
    return x.market((i, s) => t.dir[i] === s && t.dir[i - 1] !== s, (i, s) => (s > 0 ? Math.min(t.line[i], x.l[i]) : Math.max(t.line[i], x.h[i])) - s * 0.5 * x.atr[i], { flip: t.dir });
  },
};
