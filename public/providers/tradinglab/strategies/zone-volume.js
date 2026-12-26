// Supply/demand có volume lớn. Video: #69.
// Giả định thêm vì video không nêu rõ: volume cao là 1,5 lần trung bình 20 nến.
import { supplyDemand } from '../../../backtest/lib.js';

export default {
  id: 'zone-volume',
  name: 'Supply/demand có volume lớn',
  videos: [69],
  rules: 'Vùng cung cầu có volume cao rồi giảm khi giá rời vùng; vào khi giá quay lại.',
  signals(x) {
    return supplyDemand(x, { filter: (z) => x.v[z.origin] > 1.5 * x.volume(20)[z.origin] && x.v[z.at] < x.v[z.origin] });
  },
};
