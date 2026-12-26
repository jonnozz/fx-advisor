// Hai FVG ngược chiều chồng nhau. Video: #74, #80, #101.

export default {
  id: 'balanced-price-range',
  name: 'Hai FVG ngược chiều chồng nhau',
  videos: [74, 80, 101],
  rules: 'FVG mới nằm chồng lên FVG ngược chiều vừa tạo. Vào ở vùng chồng, stop ngoài đáy gần nhất, target 2R.',
  signals(x) {
    return x.scan((i, s) => {
      const g = x.gap(i, s);
      if (!g) return null;
      for (let j = i - 1; j > i - 12; j--) {
        const other = x.gap(j, -s);
        if (!other) continue;
        // other = [mép gần, mép xa] theo hướng -s, nên mép trên (theo s) là other[1].
        const near = s > 0 ? Math.min(g[0], other[1]) : Math.max(g[0], other[1]), far = s > 0 ? Math.max(g[1], other[0]) : Math.min(g[1], other[0]);
        if (s * (near - far) > 0.1 * x.atr[i]) return { limit: near, stop: (s > 0 ? x.low(12) : x.high(12))[i] - s * 0.1 * x.atr[i], rr: 2 };
      }
      return null;
    });
  },
};
