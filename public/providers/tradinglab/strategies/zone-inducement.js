// Bỏ vùng gần, vào vùng xa. Video: #52, #95, #117, #119, #157.
// Giả định thêm vì video không nêu rõ: vùng xa là vùng còn hiệu lực nằm dưới một vùng khác đã bị xuyên qua.
import { supplyDemand } from '../../../backtest/lib.js';

export default {
  id: 'zone-inducement',
  name: 'Bỏ vùng gần, vào vùng xa',
  videos: [52, 95, 117, 119, 157],
  rules: 'Có hai vùng cầu chồng nhau thì bỏ vùng gần (bẫy), chờ giá về vùng xa hơn.',
  signals(x) {
    return supplyDemand(x, { filter: (z) => z.nearer });
  },
};
