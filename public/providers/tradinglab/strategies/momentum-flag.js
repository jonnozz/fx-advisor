// Tăng mạnh, bám MA20 rồi phá. Video: #63.
// Giả định thêm vì video không nêu rõ: nhịp chạy trên 5 ATR trong 60 nến, đi ngang 15 nến; bỏ phần chốt 1/3.
import { map, sign } from '../../../backtest/lib.js';

export default {
  id: 'momentum-flag',
  name: 'Tăng mạnh, bám MA20 rồi phá',
  videos: [63],
  rules: 'Sau nhịp chạy mạnh, giá đi ngang bám SMA10/20 rồi phá đỉnh. Stop dưới nến phá, thoát khi đóng dưới SMA20.',
  signals(x) {
    const m = x.sma(20), hi = x.high(15), lo = x.low(15), side = map(x.n, (i) => sign(x.c[i] - m[i]));
    return x.market((i, s) => { const j = i - 1; return hi[j] - lo[j] < 3 * x.atr[j] && s * (x.c[j] - x.c[j - 60]) > 5 * x.atr[j] && Math.abs(x.c[j] - m[j]) < x.atr[j] && s * (x.c[i] - (s > 0 ? hi : lo)[j]) > 0; }, (i, s) => x.down(i, s) - s * 0.1 * x.atr[i], { flip: side });
  },
};
