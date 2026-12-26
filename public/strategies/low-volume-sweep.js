// Rơi qua thanh khoản nhưng volume thấp. Video: #121.

export default {
  id: 'low-volume-sweep',
  name: 'Rơi qua thanh khoản nhưng volume thấp',
  videos: [121],
  rules: 'Giá thủng swing với volume quanh trung bình rồi đóng lại trên mức đó. Target ở đỉnh gần nhất.',
  signals(x) {
    const vol = x.volume(20);
    return x.market((i, s) => { const level = (s > 0 ? x.swing.low : x.swing.high)[i - 1]; return s * (x.down(i, s) - level) < 0 && s * (x.c[i] - level) > 0 && x.v[i] < 1.1 * vol[i] && s * (x.c[i - 6] - level) > x.atr[i]; }, (i, s) => x.down(i, s) - s * 0.3 * x.atr[i], { target: (i, s) => (s > 0 ? x.high(20) : x.low(20))[i] });
  },
};
