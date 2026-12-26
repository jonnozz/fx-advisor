// Kênh giá dốc. Video: #11.
// Giả định thêm vì video không nêu rõ: kênh rộng 2 độ lệch chuẩn, stop 1 ATR ngoài nến chạm.
import { channel } from '../../../backtest/lib.js';

export default {
  id: 'channel-bounce',
  name: 'Kênh giá dốc',
  videos: [11],
  rules: 'Kênh hồi quy 100 nến dốc lên, giá chạm mép dưới thì mua, target ở mép trên.',
  signals(x) {
    const { slope, middle, width } = channel(x.c, 100);
    return x.market((i, s) => s * slope[i] * 100 > 3 * x.atr[i] && s * (x.down(i, s) - (middle[i] - s * width[i])) <= 0 && s * (x.c[i] - x.o[i]) > 0, (i, s) => x.down(i, s) - s * x.atr[i], { target: (i, s) => middle[i] + s * width[i] });
  },
};
