// FVG giữ mốc 50%. Video: #144.
// Giả định thêm vì video không nêu rõ: FVG rộng tối thiểu nửa ATR.

export default {
  id: 'fvg-hold-50',
  name: 'FVG giữ mốc 50%',
  videos: [144],
  rules: 'Giá hồi vào FVG nhưng đóng trên mốc 50%, nến sau phá qua nến đó. Stop ngoài FVG, target 2R.',
  signals(x) {
    const out = [];
    for (const s of [1, -1]) {
      let zone = null;
      for (let i = 251; i < x.n; i++) {
        if (zone) {
          const half = (zone.near + zone.far) / 2;
          if (s * (x.c[i] - half) < 0 || i - zone.at > 60) zone = null;
          else if (zone.hit && s * (x.c[i] - x.up(zone.hit, s)) > 0) { out.push({ i, side: s, stop: zone.far - s * 0.2 * x.atr[i], rr: 2 }); zone = null; }
          else if (s * (x.down(i, s) - zone.near) <= 0) zone.hit = i;
        }
        const g = x.gap(i, s);
        if (g && s * (g[0] - g[1]) > 0.5 * x.atr[i]) zone = { at: i, near: g[0], far: g[1] };
      }
    }
    return out;
  },
};
