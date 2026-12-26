// Đánh ngược cú phá biên range. Video: #131.
// Giả định thêm vì video không nêu rõ: range 40 nến cao dưới 5 ATR; đợi đóng lại bên trong mới vào.

export default {
  id: 'range-fade',
  name: 'Đánh ngược cú phá biên range',
  videos: [131],
  rules: 'Thị trường đi ngang, giá thò ra ngoài biên rồi đóng lại bên trong. Target ở biên đối diện.',
  signals(x) {
    const hi = x.high(40), lo = x.low(40);
    return x.market((i, s) => { const j = i - 1, edge = (s > 0 ? lo : hi)[j]; return hi[j] - lo[j] < 5 * x.atr[j] && s * (x.down(i, s) - edge) < 0 && s * (x.c[i] - edge) > 0; }, (i, s) => x.down(i, s) - s * 0.5 * x.atr[i], { target: (i, s) => (s > 0 ? hi : lo)[i - 1] });
  },
};
