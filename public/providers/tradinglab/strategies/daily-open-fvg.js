// Dưới giá mở ngày + FVG. Video: #72, #81, #87.
// Giả định thêm vì video không nêu rõ: lời tối thiểu bằng rủi ro.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'daily-open-fvg',
  name: 'Dưới giá mở ngày + FVG',
  videos: [72, 81, 87],
  rules: 'Ngày trước tăng, hôm nay giá xuống dưới giá mở ngày rồi phá cấu trúc lên để lại FVG. Vào ở FVG, target ở đỉnh trong ngày.',
  signals(x) {
    const DAY = 86_400_000, open = new Float64Array(x.n), bias = new Float64Array(x.n), days = new Map(x.daily.map((d) => [Number(d[0]), Math.sign(d[4] - d[1])]));
    for (let i = 0; i < x.n; i++) {
      const start = x.t[i] - (x.t[i] % DAY);
      open[i] = i && x.t[i - 1] >= start ? open[i - 1] : x.o[i];
      bias[i] = days.get(start - DAY) ?? 0;
    }
    return sweep(x, { entry: 'fvg', span: 30, look: 50, minRr: 1 }).filter((q) => bias[q.i] === q.side && q.side * (q.limit - open[q.i]) < 0);
  },
};
