// CHoCH rồi quét đáy thứ hai. Video: #138.
// Giả định thêm vì video không nêu rõ: target ở đỉnh 50 nến.

export default {
  id: 'choch-second-sweep',
  name: 'CHoCH rồi quét đáy thứ hai',
  videos: [138],
  rules: 'Đáy mới quét đáy gốc rồi phá cấu trúc lên, sau đó giá quét đáy cao hơn vừa tạo và đóng lại phía trên. Target ở đỉnh.',
  signals(x) {
    return x.market((i, s) => { const [low, before] = s > 0 ? [x.swing.low, x.swing.prevLow] : [x.swing.high, x.swing.prevHigh], at = (s > 0 ? x.swing.lowAt : x.swing.highAt)[i - 1], root = before[Math.max(0, at)]; return s * (low[i - 1] - before[i - 1]) > 0 && s * (before[i - 1] - root) < 0 && s * (x.down(i, s) - low[i - 1]) < 0 && s * (x.c[i] - low[i - 1]) > 0 && s * (x.down(i, s) - before[i - 1]) > 0; }, (i, s) => (s > 0 ? x.swing.prevLow : x.swing.prevHigh)[i] - s * 0.1 * x.atr[i], { target: (i, s) => (s > 0 ? x.high(50) : x.low(50))[i] });
  },
};
