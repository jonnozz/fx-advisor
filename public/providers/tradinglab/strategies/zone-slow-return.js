// Supply/demand, giá về chậm. Video: #49.
// Giả định thêm vì video không nêu rõ: nến lớn là thân trên 1 ATR.
import { supplyDemand } from '../../../backtest/lib.js';

export default {
  id: 'zone-slow-return',
  name: 'Supply/demand, giá về chậm',
  videos: [49],
  rules: 'Vùng cung cầu từ cú chạy mạnh, chỉ vào khi giá về từ từ, không có nến lớn ngược chiều.',
  signals(x) {
    return supplyDemand(x, { filter: (z, i, s) => { for (let k = i; k > i - 5; k--) if (-s * (x.c[k] - x.o[k]) > x.atr[i]) return false; return true; } });
  },
};
