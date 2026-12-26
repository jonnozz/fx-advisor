// Volume Profile: hồi về POC theo trend. Video: #146.
// Giả định thêm vì video không nêu rõ: profile 96 nến.
import { breaksSwing, volumeProfile } from '../../../backtest/lib.js';

export default {
  id: 'poc-pullback',
  name: 'Volume Profile: hồi về POC theo trend',
  videos: [146],
  rules: 'Nhịp mạnh vừa phá swing, chờ giá hồi về POC của nhịp đó. Stop ngoài value area, target ở đỉnh nhịp.',
  signals(x) {
    return x.scan((i, s) => {
      if (!breaksSwing(x, i, s) || s * (x.c[i] - x.c[i - 96]) < 4 * x.atr[i]) return null;
      const { poc, low, high } = volumeProfile(x, i);
      return { limit: poc, stop: (s > 0 ? low : high) - s * 0.2 * x.atr[i], target: x.up(i, s) };
    });
  },
};
