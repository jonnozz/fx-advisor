// Rejection block. Video: #46.
// Giả định thêm vì video không nêu rõ: râu tối thiểu nửa nến, giá phải chạy 2 ATR.

export default {
  id: 'rejection-block',
  name: 'Rejection block',
  videos: [46],
  rules: 'Swing có râu dài rồi giá chạy mạnh; vào khi giá quay lại vùng râu. Stop ngoài râu, target ở đỉnh/đáy trước.',
  signals(x) {
    return x.scan((i, s) => {
      const at = s > 0 ? x.swing.lowAt : x.swing.highAt, j = at[i];
      if (j < 0 || j === at[i - 1]) return null;
      const body = s > 0 ? Math.min(x.o[j], x.c[j]) : Math.max(x.o[j], x.c[j]), wick = s * (body - x.down(j, s)), top = (s > 0 ? x.high(5) : x.low(5))[i];
      if (wick < 0.5 * (x.h[j] - x.l[j]) || s * (top - body) < 2 * x.atr[i]) return null;
      return { limit: body, stop: x.down(j, s) - s * 0.1 * x.atr[i], target: top };
    });
  },
};
