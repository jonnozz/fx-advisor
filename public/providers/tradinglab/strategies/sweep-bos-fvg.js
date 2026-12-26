// Quét thanh khoản + phá cấu trúc + FVG. Video: #25, #34, #61, #75, #76, #83, #90, #94, #97, #126, #156.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'sweep-bos-fvg',
  name: 'Quét thanh khoản + phá cấu trúc + FVG',
  videos: [25, 34, 61, 75, 76, 83, 90, 94, 97, 126, 156],
  rules: 'Quét swing, phá cấu trúc bằng thân nến, chờ hồi về FVG. Stop ngoài cú quét, target ở đỉnh hoặc đáy trước.',
  signals(x) {
    return sweep(x, { entry: 'fvg', span: 30, look: 50, minRr: 1 });
  },
};
