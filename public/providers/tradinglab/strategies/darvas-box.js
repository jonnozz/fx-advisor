// Darvas Box. Video: #54.
// Giả định thêm vì video không nêu rõ: hộp cao dưới 2,5 ATR, nhịp trước đó trên 3 ATR.

export default {
  id: 'darvas-box',
  name: 'Darvas Box',
  videos: [54],
  rules: 'Tăng mạnh, đi ngang thành hộp 12 nến, rồi phá lên. Stop ở đáy hộp, target 2R.',
  signals(x) {
    const hi = x.high(12), lo = x.low(12);
    return x.market((i, s) => { const j = i - 1, height = hi[j] - lo[j], edge = (s > 0 ? hi : lo)[j]; return height < 2.5 * x.atr[j] && s * (x.c[i] - edge) > 0 && s * (x.c[j - 12] - x.c[j - 36]) > 3 * x.atr[j] && s * (x.c[i] - x.o[i]) > 0.8 * x.atr[i]; }, (i, s) => (s > 0 ? lo : hi)[i - 1], { rr: 2 });
  },
};
