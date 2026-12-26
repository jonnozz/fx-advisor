// Nến ngủ rồi nến nổ. Video: #96.
// Giả định thêm vì video không nêu rõ: nến nổ phải trên 1 ATR; target 2R.

export default {
  id: 'boring-explosive',
  name: 'Nến ngủ rồi nến nổ',
  videos: [96],
  rules: 'Nến có râu dài hơn thân, theo sau là nến thân lớn hơn ít nhất 50%. Vào khi giá quay về nến ngủ, target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const j = i - 1, size = x.h[j] - x.l[j], move = s * (x.c[i] - x.o[i]);
      return Math.abs(x.c[j] - x.o[j]) < 0.5 * size && move > 1.5 * size && move > x.atr[j] ? { limit: x.up(j, s), stop: x.down(j, s) - s * 0.1 * x.atr[i], rr: 2 } : null;
    });
  },
};
