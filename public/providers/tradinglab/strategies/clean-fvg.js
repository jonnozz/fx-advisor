// FVG tốt: nến 3 đi ngang. Video: #84, #85.
// Giả định thêm vì video không nêu rõ: nến giữa trên 1,2 ATR, nến ba dưới 0,5 ATR.

export default {
  id: 'clean-fvg',
  name: 'FVG tốt: nến 3 đi ngang',
  videos: [84, 85],
  rules: 'Nến giữa chạy mạnh, nến thứ ba nhỏ. Vào khi giá quay về FVG, stop ngoài FVG, target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const g = x.gap(i, s);
      if (!g || s * (x.c[i - 1] - x.o[i - 1]) < 1.2 * x.atr[i - 1] || Math.abs(x.c[i] - x.o[i]) > 0.5 * x.atr[i] || s * (x.c[i] - x.up(i - 1, s)) > 0) return null;
      return { limit: g[0], stop: g[1] - s * 0.3 * x.atr[i], rr: 2 };
    });
  },
};
