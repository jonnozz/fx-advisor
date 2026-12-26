// Phá cấu trúc 0,273 + order block. Video: #82.
// Giả định thêm vì video không nêu rõ: target 2R.

export default {
  id: 'msb-order-block',
  name: 'Phá cấu trúc 0,273 + order block',
  videos: [82],
  rules: 'Giá vượt đỉnh thêm 0,273 nhịp trước mới tính là phá; vào khi hồi về order block. Target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const top = (s > 0 ? x.swing.high : x.swing.low)[i], j = (s > 0 ? x.swing.lowAt : x.swing.highAt)[i];
      if (j < 0) return null;
      const low = x.down(j, s), level = top + 0.273 * (top - low);
      if (!(s * (top - low) > 0) || s * (x.c[i] - level) <= 0 || s * (x.c[i - 1] - level) > 0) return null;
      for (let k = i; k >= j - 3; k--) if (s * (x.c[k] - x.o[k]) < 0) return { limit: x.up(k, s), stop: x.down(k, s) - s * 0.1 * x.atr[i], rr: 2 };
      return null;
    });
  },
};
