// Breakout bằng nến mạnh. Video: #7, #43.

export default {
  id: 'strong-breakout',
  name: 'Breakout bằng nến mạnh',
  videos: [7, 43],
  rules: 'Nến thân lớn hơn 1,2 ATR đóng hẳn qua swing. Stop ngay dưới mức vừa phá, target 1,5R.',
  signals(x) {
    const level = (i, s) => (s > 0 ? x.swing.high : x.swing.low)[i - 1];
    return x.market((i, s) => s * (x.c[i] - level(i, s)) > 0.5 * Math.abs(x.c[i] - x.o[i]) && s * (x.c[i - 1] - level(i - 1, s)) <= 0 && s * (x.c[i] - x.o[i]) > 1.2 * x.atr[i], (i, s) => level(i, s) - s * 0.25 * x.atr[i], { rr: 1.5 });
  },
};
