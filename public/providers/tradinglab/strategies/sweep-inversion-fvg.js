// Quét thanh khoản + inversion FVG. Video: #110, #114.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'sweep-inversion-fvg',
  name: 'Quét thanh khoản + inversion FVG',
  videos: [110, 114],
  rules: 'Quét swing rồi đóng cửa vượt qua FVG ngược chiều. Target ở đỉnh hoặc đáy trước.',
  signals(x) {
    return sweep(x, { entry: 'inversion', span: 20, look: 50, minRr: 1 });
  },
};
