// Supply/demand vùng giá tốt. Video: #53, #98, #108, #148.
import { zones } from '../../../backtest/lib.js';

export default {
  id: 'supply-demand',
  name: 'Supply/demand vùng giá tốt',
  videos: [53, 98, 108, 148],
  rules: 'Vùng cung cầu có phá cấu trúc, nằm ở nửa giá tốt, lời tối thiểu 2,5R.',
  signals(x) {
    return zones(x, 'demand');
  },
};
