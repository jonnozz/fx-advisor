// Quét biên giờ đầu phiên New York. Video: #113.
// Giả định thêm vì video không nêu rõ: vào khi nến quét đóng cửa, không chờ FVG.
import { newYork } from '../../../backtest/lib.js';

export default {
  id: 'ny-first-hour',
  name: 'Quét biên giờ đầu phiên New York',
  videos: [113],
  rules: 'Giờ đầu 9:30-10:30 New York tạo range; râu quét biên rồi đóng lại bên trong thì đánh ngược. Target ở biên kia.',
  frames: ['15m'],
  signals(x) {
    const out = [];
    let day = '', hi, lo, done;
    for (let i = 0; i < x.n; i++) {
      const { date, minute } = newYork(x.t[i]);
      if (date !== day) { day = date; hi = -Infinity; lo = Infinity; done = false; }
      if (minute >= 570 && minute < 630) { hi = Math.max(hi, x.h[i]); lo = Math.min(lo, x.l[i]); }
      if (done || minute < 630 || minute >= 900 || hi < lo || i <= 250) continue;
      for (const s of [1, -1]) {
        const edge = s > 0 ? lo : hi;
        if (s * (x.down(i, s) - edge) < 0 && s * (x.c[i] - edge) > 0) { out.push({ i, side: s, stop: x.down(i, s) - s * 0.2 * x.atr[i], target: s > 0 ? hi : lo }); done = true; break; }
      }
    }
    return out;
  },
};
