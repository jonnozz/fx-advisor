// Đặt lệnh chờ ở chỗ người khác đặt stop. Video: #116.
// Giả định thêm vì video không nêu rõ: cách đáy 0,2 ATR, stop thêm 1 ATR.

export default {
  id: 'stop-hunt-limit',
  name: 'Đặt lệnh chờ ở chỗ người khác đặt stop',
  videos: [116],
  rules: 'Trend tăng, đặt mua ngay dưới đáy cao hơn gần nhất. Target ở đỉnh gần nhất.',
  signals(x) {
    return x.scan((i, s) => {
      const at = s > 0 ? x.swing.lowAt : x.swing.highAt, low = (s > 0 ? x.swing.low : x.swing.high)[i], before = (s > 0 ? x.swing.prevLow : x.swing.prevHigh)[i], top = (s > 0 ? x.swing.high : x.swing.low)[i];
      if (at[i] === at[i - 1] || !(s * (low - before) > 0) || !(s * (top - low) > x.atr[i])) return null;
      const limit = low - s * 0.2 * x.atr[i];
      return { limit, stop: limit - s * x.atr[i], target: top };
    });
  },
};
