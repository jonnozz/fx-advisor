// FVG nửa giá tốt + nến xác nhận. Video: #77, #79.
import { breaksSwing } from '../../../backtest/lib.js';

export default {
  id: 'fvg-discount-confirm',
  name: 'FVG nửa giá tốt + nến xác nhận',
  videos: [77, 79],
  rules: 'FVG chưa bị chạm ở nửa dưới của nhịp vừa phá cấu trúc; vào khi nến chạm và đóng lại trên vùng. Target ở đỉnh nhịp.',
  signals(x) {
    const out = [];
    for (const s of [1, -1]) {
      let zone = null;
      for (let i = 251; i < x.n; i++) {
        if (zone && i > zone.at) {
          if (s * (x.c[i] - zone.far) < 0 || i - zone.at > 100) zone = null;
          else if (s * (x.down(i, s) - zone.near) <= 0) { out.push({ i, side: s, stop: zone.stop, target: zone.top }); zone = null; }
        }
        if (!breaksSwing(x, i, s)) continue;
        const from = (s > 0 ? x.swing.lowAt : x.swing.highAt)[i], top = x.up(i, s), base = from >= 0 ? x.down(from, s) : NaN;
        if (!(s * (top - base) > 3 * x.atr[i])) continue;
        for (let j = from + 2; j <= i; j++) {
          const g = x.gap(j, s);
          if (g && s * (g[0] - (top + base) / 2) < 0) { zone = { at: i, near: g[0], far: g[1], stop: x.down(j - 1, s), top }; break; }
        }
      }
    }
    return out;
  },
};
