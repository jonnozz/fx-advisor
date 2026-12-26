// Order block + nến xác nhận. Video: #29, #31.
// Giả định thêm vì video không nêu rõ: order block là nến ngược chiều cuối cùng trước cú phá swing.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'order-block-confirm',
  name: 'Order block + nến xác nhận',
  videos: [29, 31],
  rules: 'Giá về order block chưa bị chạm, có nến nhấn chìm hoặc nến thuận đóng tại đó. Stop ngoài block, target ở đỉnh/đáy gần nhất.',
  signals(x) {
    const out = [];
    for (const s of [1, -1]) {
      let block = null;
      for (let i = 251; i < x.n; i++) {
        if (block) {
          const touched = s * (x.down(i, s) - block.near) <= 0;
          if (s * (x.c[i] - block.far) < 0 || i - block.at > 200) block = null;
          else if (touched && s * (x.c[i] - x.o[i]) > 0 && s * (x.c[i] - block.near) >= 0) { out.push({ i, side: s, stop: block.far - s * 0.1 * x.atr[i], target: block.top }); block = null; }
          else if (touched && i - (block.first ??= i) > 5) block = null;
        }
        if (!breaksSwing(x, i, s)) continue;
        for (let j = i; j > i - 15; j--) if (s * (x.c[j] - x.o[j]) < 0) { block = { at: i, near: x.up(j, s), far: x.down(j, s), top: x.up(i, s) }; break; }
      }
    }
    return out;
  },
};
