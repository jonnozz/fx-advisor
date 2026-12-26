// Phá FVG 4H ngược chiều. Video: #102.
// Giả định thêm vì video không nêu rõ: tìm FVG nhỏ trong 6 nến sau khi phá; target 2R.

export default {
  id: 'fvg-4h-broken',
  name: 'Phá FVG 4H ngược chiều',
  videos: [102],
  rules: 'Nến đóng vượt hẳn FVG 4H ngược chiều, rồi khung nhỏ có FVG thuận chiều. Vào ở FVG nhỏ, target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const g = x.gap(i, s);
      if (!g) return null;
      for (let j = i; j > i - 6; j--) {
        const against = x.gap4h(j - 1, -s);
        if (against && s * (x.c[j] - against[1]) > 0 && s * (x.c[j - 1] - against[1]) <= 0) return { limit: g[0], stop: (s > 0 ? x.low(12) : x.high(12))[i] - s * 0.1 * x.atr[i], rr: 2 };
      }
      return null;
    });
  },
};
