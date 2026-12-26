// Vượt pivot P ngày. Video: #32.
// Giả định thêm vì video không nêu rõ: stop 1,5 ATR ngoài pivot.

export default {
  id: 'daily-pivot-trend',
  name: 'Vượt pivot P ngày',
  videos: [32],
  rules: 'Giá đóng cửa vượt pivot P của ngày hôm trước thì đánh theo hướng đó. Target 2R.',
  signals(x) {
    return x.market((i, s) => x.pivot[i] > 0 && x.pivot[i] === x.pivot[i - 1] && s * (x.c[i] - x.pivot[i]) > 0 && s * (x.c[i - 1] - x.pivot[i]) <= 0, (i, s) => x.pivot[i] - s * 1.5 * x.atr[i], { rr: 2 });
  },
};
