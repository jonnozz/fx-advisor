// Bias theo nến ngày. Video: #154.
// Giả định thêm vì video không nêu rõ: stop nửa biên độ nến ngày vừa đóng.

export default {
  id: 'daily-bias',
  name: 'Bias theo nến ngày',
  videos: [154],
  rules: 'Nến ngày đóng trên đỉnh ngày trước, hoặc quét đáy ngày trước rồi đóng lại bên trong, thì hôm sau mua đầu ngày và bán cuối ngày.',
  signals(x) {
    const DAY = 86_400_000, out = [], flip = new Float64Array(x.n), days = new Map(x.daily.map((d, k) => [Number(d[0]), k])), value = (k, column) => Number(x.daily[k][column]);
    for (let i = 251; i < x.n; i++) {
      const start = x.t[i] + x.frameMs, k = days.get(start - DAY);
      if (start % DAY || !(k > 0)) continue;
      const close = value(k, 4), top = value(k - 1, 2), bottom = value(k - 1, 3);
      const side = close > top ? 1 : close < bottom ? -1 : value(k, 3) < bottom ? 1 : value(k, 2) > top ? -1 : 0;
      if (!side) continue;
      out.push({ i, side, stop: x.c[i] - (side * (value(k, 2) - value(k, 3))) / 2, flip });
      const last = i + DAY / x.frameMs;
      if (last < x.n) flip[last] = -side;
    }
    return out;
  },
};
