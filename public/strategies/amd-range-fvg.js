// AMD: đi ngang, phá giả, FVG. Video: #78, #158, #159.
// Giả định thêm vì video không nêu rõ: range cao dưới 4 ATR, bật lại trong 12 nến.

export default {
  id: 'amd-range-fvg',
  name: 'AMD: đi ngang, phá giả, FVG',
  videos: [78, 158, 159],
  rules: 'Range 24 nến bị phá giả một phía, bật lại để lại FVG. Vào ở FVG, stop ngoài cú phá giả, target 2R.',
  signals(x) {
    const hi = x.high(24), lo = x.low(24), out = [];
    for (const s of [1, -1]) for (let i = 280; i < x.n; i++) {
      const j = i - 1, edge = (s > 0 ? lo : hi)[j];
      if (hi[j] - lo[j] > 4 * x.atr[j] || s * (x.down(i, s) - edge) >= 0) continue;
      let far = x.down(i, s), k = i;
      for (; k < Math.min(i + 12, x.n); k++) {
        far = s > 0 ? Math.min(far, x.l[k]) : Math.max(far, x.h[k]);
        const g = k > i + 1 && x.gap(k, s);
        if (g && s * (x.c[k] - edge) > 0) { out.push({ i: k, side: s, limit: g[0], stop: far - s * 0.1 * x.atr[k], rr: 2 }); break; }
      }
      i = k;
    }
    return out;
  },
};
