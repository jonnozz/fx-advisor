// 3 Supertrend. Video: #6.

export default {
  id: 'three-supertrend',
  name: '3 Supertrend',
  videos: [6],
  rules: 'Ba Supertrend (12/3, 10/1, 11/2) cùng đổi sang một màu. Stop ở đường chậm nhất, target 1,5R.',
  signals(x) {
    const all = x.three(), slow = x.supertrend(12, 3).line;
    return x.market((i, s) => all[i] === s && all[i - 1] !== s, (i) => slow[i], { rr: 1.5 });
  },
};
