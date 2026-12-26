// Quét đỉnh/đáy ngày hôm trước + FVG. Video: #99, #149.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'daily-level-sweep',
  name: 'Quét đỉnh/đáy ngày hôm trước + FVG',
  videos: [99, 149],
  rules: 'Quét PDH/PDL, phá cấu trúc, vào ở FVG; chỉ nhận khi lời tối thiểu 2,5R.',
  signals(x) {
    return sweep(x, { daily: true, entry: 'fvg', span: 48, look: 96, minRr: 2.5 });
  },
};
