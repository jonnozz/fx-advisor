// Supply/demand sau cú quét. Video: #103, #104, #129, #134, #161.
import { supplyDemand } from '../../../backtest/lib.js';

export default {
  id: 'zone-after-sweep',
  name: 'Supply/demand sau cú quét',
  videos: [103, 104, 129, 134, 161],
  rules: 'Chỉ nhận vùng cầu hình thành sau khi giá đã quét đáy trước. Stop dưới đáy cú quét, target ở đỉnh.',
  signals(x) {
    return supplyDemand(x, { filter: (z) => z.swept });
  },
};
