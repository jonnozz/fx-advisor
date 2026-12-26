// Volume Profile: bật ở mép value area. Video: #33, #145, #150.
// Giả định thêm vì video không nêu rõ: profile 96 nến, 30 mức giá.
import { volumeProfile } from '../../../backtest/lib.js';

export default {
  id: 'value-area-rejection',
  name: 'Volume Profile: bật ở mép value area',
  videos: [33, 145, 150],
  rules: 'Giá thủng mép value area của 96 nến rồi để lại râu dài và đóng lại bên trong. Target ở POC.',
  signals(x) {
    return x.scan((i, s) => {
      const size = x.h[i] - x.l[i], body = s > 0 ? Math.min(x.o[i], x.c[i]) : Math.max(x.o[i], x.c[i]);
      if (s * (body - x.down(i, s)) < 0.5 * size) return null; // râu dài, xét trước vì tính volume profile tốn thời gian
      const { poc, low, high } = volumeProfile(x, i - 1), edge = s > 0 ? low : high;
      return s * (x.down(i, s) - edge) < 0 && s * (x.c[i] - edge) > 0 ? { stop: x.down(i, s) - s * 0.2 * x.atr[i], target: poc } : null;
    });
  },
};
