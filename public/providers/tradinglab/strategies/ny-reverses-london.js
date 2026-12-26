// New York đảo chiều London. Video: #40.
// Giả định thêm vì video không nêu rõ: London tính 3:00-9:30 giờ New York, phải chạy trên 2 ATR; stop 1 ATR ngoài cực trị phiên.
import { newYork } from '../../../backtest/lib.js';

export default {
  id: 'ny-reverses-london',
  name: 'New York đảo chiều London',
  videos: [40],
  rules: 'Phiên London chạy một hướng thì 9:30 New York đánh ngược lại. Target ở giá mở phiên London.',
  frames: ['5m', '15m'],
  signals(x) {
    const out = [];
    let day = '', open, hi, lo;
    for (let i = 0; i < x.n; i++) {
      const { date, minute } = newYork(x.t[i]);
      if (minute >= 180 && minute < 570) {
        if (date !== day) { day = date; open = x.o[i]; hi = -Infinity; lo = Infinity; }
        hi = Math.max(hi, x.h[i]); lo = Math.min(lo, x.l[i]);
      }
      if (minute + x.frameMs / 60_000 !== 570 || date !== day || i <= 250) continue;
      const move = x.c[i] - open, s = -Math.sign(move);
      if (Math.abs(move) > 2 * x.atr[i]) out.push({ i, side: s, stop: (s > 0 ? lo : hi) - s * x.atr[i], target: open });
    }
    return out;
  },
};
