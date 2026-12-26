// Supply/demand + nến xác nhận. Video: #120, #142.
// Giả định thêm vì video không nêu rõ: râu tối thiểu nửa nến, chờ tối đa 6 nến.
import { supplyDemand } from '../../../backtest/lib.js';

export default {
  id: 'zone-confirm',
  name: 'Supply/demand + nến xác nhận',
  videos: [120, 142],
  rules: 'Giá chạm vùng, có nến râu dài rồi nến mạnh thuận chiều mới vào.',
  signals(x) {
    return supplyDemand(x, { confirm: true });
  },
};
