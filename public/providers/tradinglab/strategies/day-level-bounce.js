// Bật ở đỉnh/đáy ngày hôm trước. Video: #62.
// Giả định thêm vì video không nêu rõ: bỏ mức pre-market vì mã này chạy 24 giờ.

export default {
  id: 'day-level-bounce',
  name: 'Bật ở đỉnh/đáy ngày hôm trước',
  videos: [62],
  rules: 'Giá chạm đáy ngày trước rồi đóng nến thuận chiều phía trên nó thì mua. Target ở đỉnh ngày trước.',
  signals(x) {
    return x.market((i, s) => { const level = (s > 0 ? x.dayLow : x.dayHigh)[i], mid = (x.h[i] + x.l[i]) / 2; return level > 0 && s * (x.down(i, s) - level) <= 0 && s * (x.c[i] - level) > 0 && s * (x.c[i] - mid) > 0 && s * (x.c[i - 1] - level) > 0; }, (i, s) => x.down(i, s) - s * 0.3 * x.atr[i], { target: (i, s) => (s > 0 ? x.dayHigh : x.dayLow)[i] });
  },
};
