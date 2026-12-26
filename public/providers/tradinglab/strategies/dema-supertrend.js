// DEMA200 + Supertrend. Video: #9, #13.
import { ema, map } from '../../../backtest/lib.js';

export default {
  id: 'dema-supertrend',
  name: 'DEMA200 + Supertrend',
  videos: [9, 13],
  rules: 'Supertrend 12/3 xanh và giá trên DEMA200. Thoát khi Supertrend đổi màu.',
  signals(x) {
    const e = x.ema(200), e2 = ema(e, 200), st = x.supertrend(12, 3), state = map(x.n, (i) => { const d = 2 * e[i] - e2[i]; return st.dir[i] * (x.c[i] - d) > 0 ? st.dir[i] : 0; });
    return x.market((i, s) => state[i] === s && state[i - 1] !== s, (i) => st.line[i], { flip: st.dir });
  },
};
