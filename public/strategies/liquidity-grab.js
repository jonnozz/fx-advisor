// Liquidity grab bằng râu nến. Video: #48, #50, #51.

export default {
  id: 'liquidity-grab',
  name: 'Liquidity grab bằng râu nến',
  videos: [48, 50, 51],
  rules: 'Râu quét qua swing rồi đóng lại bên trong, râu dài hơn nửa nến. Stop ngoài râu, target 2R.',
  signals(x) {
    return x.market((i, s) => { const level = (s > 0 ? x.swing.low : x.swing.high)[i - 1], body = s > 0 ? Math.min(x.o[i], x.c[i]) : Math.max(x.o[i], x.c[i]); return s * (x.down(i, s) - level) < 0 && s * (x.c[i] - level) > 0 && s * (body - x.down(i, s)) > 0.5 * (x.h[i] - x.l[i]); }, (i, s) => x.down(i, s) - s * 0.05 * x.atr[i], { rr: 2 });
  },
};
