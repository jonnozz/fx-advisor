// Nến lớn volume cao phá swing. Video: #140.
// Giả định thêm vì video không nêu rõ: ngưỡng volume gấp đôi trung bình 20 nến; target 2R.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'volume-breakout',
  name: 'Nến lớn volume cao phá swing',
  videos: [140],
  rules: 'Nến thân trên 1 ATR, volume gấp đôi trung bình, đóng vượt swing. Stop ở đáy nến, target 2R.',
  signals(x) {
    const vol = x.volume(20);
    return x.market((i, s) => breaksSwing(x, i, s) && s * (x.c[i] - x.o[i]) > x.atr[i] && x.v[i] > 2 * vol[i], (i, s) => x.down(i, s) - s * 0.1 * x.atr[i], { rr: 2 });
  },
};
