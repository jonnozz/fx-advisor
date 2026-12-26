// Động lượng 4 khoảng (AHL). Video: #155.
// Giả định thêm vì video không nêu rõ: bỏ phần chỉnh khối lượng, stop 3 lần biên độ ngày trung bình.


export default {
  id: 'multi-momentum',
  name: 'Động lượng 4 khoảng (AHL)',
  videos: [155],
  rules: 'Giá cao hơn cả 1 tuần, 2 tuần, 1 tháng, 2 tháng trước thì mua, xét lại mỗi thứ Hai, thoát khi tổng điểm hết dương.',
  frames: ['1h'],
  signals(x) {
    const DAY = 86_400_000, days = new Map(x.daily.map((d, k) => [Number(d[0]), k])), close = (k) => Number(x.daily[k][4]), flip = new Float64Array(x.n), out = [];
    let side = 0;
    for (let i = 0; i < x.n; i++) {
      const start = x.t[i] + x.frameMs, k = days.get(start - DAY);
      if (start % DAY || new Date(start).getUTCDay() !== 1 || !(k >= 61)) continue;
      const score = [7, 14, 30, 60].reduce((total, back) => total + Math.sign(close(k) - close(k - back)), 0);
      if (side && side * score <= 0) { flip[i] = -side; side = 0; }
      if (Math.abs(score) !== 4) continue;
      side = Math.sign(score);
      const range = x.daily.slice(k - 13, k + 1).reduce((total, d) => total + d[2] - d[3], 0) / 14;
      if (i > 250) out.push({ i, side, stop: x.c[i] - side * 3 * range, flip });
    }
    return out;
  },
};
