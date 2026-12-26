// Mẫu ABC + RSI 50. Video: #36.

export default {
  id: 'abc-breakout',
  name: 'Mẫu ABC + RSI 50',
  videos: [36],
  rules: 'Đáy A, đỉnh B, đáy C cao hơn A; RSI tại B trên 50, tại C cao hơn A; vào khi phá B. Stop ở C, target 2R.',
  signals(x) {
    const r = x.rsi(14), points = [], out = [], k = 5;
    for (let i = 2 * k; i < x.n; i++) {
      const j = i - k;
      let top = true, bottom = true;
      for (let q = j - k; q <= i; q++) { if (x.h[q] > x.h[j]) top = false; if (x.l[q] < x.l[j]) bottom = false; }
      if (top) points.push([j, 1]);
      else if (bottom) points.push([j, -1]);
      if (points.length < 3 || i <= 250) continue;
      const [[A, a], [B, b], [C, c]] = points.slice(-3), s = b;
      if (a !== -s || c !== -s || i - C > 30) continue;
      const [pa, pb, pc] = [x.down(A, s), x.up(B, s), x.down(C, s)];
      if (s * (pc - pa) > 0 && s * (r[B] - 50) > 0 && s * (r[C] - r[A]) > 0 && s * (x.c[i] - pb) > 0 && s * (x.c[i - 1] - pb) <= 0) out.push({ i, side: s, stop: pc, rr: 2 });
    }
    return out;
  },
};
