// Phá range rồi hồi về test. Video: #58.
// Giả định thêm vì video không nêu rõ: range cao dưới 5 ATR.

export default {
  id: 'range-break-retest',
  name: 'Phá range rồi hồi về test',
  videos: [58],
  rules: 'Phá range 48 nến bằng nến mạnh, chờ hồi về mép range. Stop giữa range, target 2R.',
  signals(x) {
    const hi = x.high(48), lo = x.low(48);
    return x.scan((i, s) => { const j = i - 1, height = hi[j] - lo[j], edge = (s > 0 ? hi : lo)[j]; return height < 5 * x.atr[j] && s * (x.c[i] - edge) > 0.3 * x.atr[i] && s * (x.c[i] - x.o[i]) > x.atr[i] ? { limit: edge, stop: (hi[j] + lo[j]) / 2, rr: 2 } : null; });
  },
};
