// Vùng cung cầu từ cú chạy mạnh. Video: #45, #93.
// Giả định thêm vì video không nêu rõ: nến chạy có thân trên 1,5 ATR.

export default {
  id: 'impulse-zone',
  name: 'Vùng cung cầu từ cú chạy mạnh',
  videos: [45, 93],
  rules: 'Nến chạy mạnh kèm FVG; chờ giá hồi về nến gốc. Stop ngoài nến gốc, target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const j = i - 1, g = x.gap(i, s);
      if (!g || s * (x.c[j] - x.o[j]) < 1.5 * x.atr[j - 1]) return null;
      return { limit: x.up(j - 1, s), stop: x.down(j - 1, s) - s * 0.2 * x.atr[i], rr: 2 };
    });
  },
};
