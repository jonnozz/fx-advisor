// Williams Fractal + 3 MA. Video: #3.

export default {
  id: 'fractal-3ma',
  name: 'Williams Fractal + 3 MA',
  videos: [3],
  rules: 'MA20 trên MA50 trên MA100, giá hồi dưới MA20 tạo fractal đáy. Stop ở MA50 hoặc MA100, target 1,5R.',
  signals(x) {
    const [a, b, d] = [20, 50, 100].map((k) => x.sma(k));
    return x.market((i, s) => {
      const p = x.down(i - 2, s);
      return [0, 1, 3, 4].every((k) => s * (x.down(i - k, s) - p) > 0) && s * (a[i] - b[i]) > 0 && s * (b[i] - d[i]) > 0 && s * (a[i] - p) > 0 && s * (x.c[i] - d[i]) > 0;
    }, (i, s) => (s * (x.down(i - 2, s) - b[i]) < 0 ? d[i] : b[i]), { rr: 1.5 });
  },
};
