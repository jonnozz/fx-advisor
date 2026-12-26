// Trader Kane: quét + inversion FVG sáng New York. Video: #130.
// Giả định thêm vì video không nêu rõ: bỏ điều kiện 50% nhịp ngày và chốt từng phần.
import { newYork, sweep } from '../../../backtest/lib.js';

export default {
  id: 'kane-inversion',
  name: 'Trader Kane: quét + inversion FVG sáng New York',
  videos: [130],
  rules: '9:30-11:30 New York, giá quét biên rồi phá FVG ngược chiều. Target ở phía đối diện.',
  frames: ['5m', '15m'],
  signals(x) {
    return sweep(x, { entry: 'inversion', span: 20, look: 50, minRr: 1 }).filter((q) => { const { minute } = newYork(x.t[q.i]); return minute >= 570 && minute < 690; });
  },
};
