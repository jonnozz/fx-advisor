// Fibonacci ABCD vào ở 0,88. Video: #26.

export default {
  id: 'fib-abcd',
  name: 'Fibonacci ABCD vào ở 0,88',
  videos: [26],
  rules: 'Hồi về 0,5-0,618, bật lại quá 0,382 nhưng không phá đỉnh, rồi mua ở 0,88. Stop dưới đáy nhịp, target ở đỉnh.',
  signals(x) {
    const out = [];
    for (const s of [1, -1]) {
      let used = -1;
      for (let i = 251; i < x.n; i++) {
        // Nhịp tăng: swing đáy rồi swing đỉnh, đều đã xác nhận.
        const top = (s > 0 ? x.swing.highAt : x.swing.lowAt)[i], low = (s > 0 ? x.swing.lowAt : x.swing.highAt)[top];
        if (top === used || low < 0 || low >= top || i - top > 60) continue;
        const a = x.down(low, s), b = x.up(top, s), leg = s * (b - a);
        if (leg < 4 * x.atr[i]) continue;
        let deep = 0, back = false, dead = false;
        for (let j = top + 1; j <= i; j++) {
          const pull = (s * (b - x.down(j, s))) / leg, up = (s * (b - x.up(j, s))) / leg;
          if (!back) { deep = Math.max(deep, pull); if (deep > 0.618 || up < 0) dead = true; if (deep >= 0.5 && up <= 0.382 && j > top + 1) back = true; } else if (up < 0 || pull >= 0.88) dead = true;
        }
        if (dead) { used = top; continue; }
        if (back) { used = top; out.push({ i, side: s, limit: b - s * 0.88 * leg, stop: a - s * 0.1 * x.atr[i], target: b }); }
      }
    }
    return out;
  },
};
