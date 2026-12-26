// FVG 4H rồi FVG khung nhỏ. Video: #88.

export default {
  id: 'fvg-4h-fvg',
  name: 'FVG 4H rồi FVG khung nhỏ',
  videos: [88],
  rules: 'Giá đang trong FVG 4H chưa lấp, khung nhỏ tạo FVG cùng chiều. Vào ở FVG nhỏ, target ở đỉnh gần nhất.',
  signals(x) {
    return x.scan((i, s) => {
      const big = x.gap4h(i, s), g = x.gap(i, s);
      if (!big || !g || s * ((s > 0 ? x.low(12) : x.high(12))[i] - big[0]) > 0) return null;
      return { limit: g[0], stop: (s > 0 ? x.low(12) : x.high(12))[i] - s * 0.1 * x.atr[i], target: (s > 0 ? x.high(50) : x.low(50))[i] };
    });
  },
};
