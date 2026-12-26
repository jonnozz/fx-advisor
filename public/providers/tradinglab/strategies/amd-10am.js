// AMD lúc 10:00 New York. Video: #92, #100.
// Giả định thêm vì video không nêu rõ: range là 4 nến 5m đầu; target 2R.
import { newYork } from '../../../backtest/lib.js';

export default {
  id: 'amd-10am',
  name: 'AMD lúc 10:00 New York',
  videos: [92, 100],
  rules: 'Từ 10:00 New York giá đi ngang, phá giả một phía rồi bật lại để lại FVG trước 11:30. Vào ở FVG, target 2R.',
  frames: ['5m'],
  signals(x) {
    const out = [];
    for (let i = 251; i < x.n; i++) {
      if (newYork(x.t[i]).minute !== 600) continue;
      const end = Math.min(i + 18, x.n);
      if (i + 4 >= x.n) break;
      const hi = Math.max(...x.h.subarray(i, i + 4)), lo = Math.min(...x.l.subarray(i, i + 4));
      let side = 0, far;
      for (let k = i + 4; k < end; k++) {
        if (!side) side = x.l[k] < lo ? 1 : x.h[k] > hi ? -1 : 0;
        if (!side) continue;
        far = side > 0 ? Math.min(far ?? lo, x.l[k]) : Math.max(far ?? hi, x.h[k]);
        const g = x.gap(k, side);
        if (g && side * (x.c[k] - (side > 0 ? lo : hi)) > 0) { out.push({ i: k, side, limit: g[0], stop: far - side * 0.1 * x.atr[k], rr: 2 }); break; }
      }
    }
    return out;
  },
};
