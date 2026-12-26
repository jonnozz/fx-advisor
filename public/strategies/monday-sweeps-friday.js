// Thứ Hai quét đỉnh/đáy thứ Sáu. Video: #118.
// Giả định thêm vì video không nêu rõ: ngày tính theo UTC.

export default {
  id: 'monday-sweeps-friday',
  name: 'Thứ Hai quét đỉnh/đáy thứ Sáu',
  videos: [118],
  rules: 'Thứ Hai giá quét đáy thứ Sáu rồi đóng lại phía trên thì mua. Target ở đỉnh thứ Sáu.',
  signals(x) {
    const DAY = 86_400_000, days = new Map(x.daily.map((d) => [Number(d[0]), d]));
    return x.scan((i, s) => {
      const start = x.t[i] - (x.t[i] % DAY);
      if (new Date(start).getUTCDay() !== 1) return null;
      const friday = days.get(start - 3 * DAY);
      if (!friday) return null;
      const level = Number(friday[s > 0 ? 3 : 2]);
      return s * (x.down(i, s) - level) < 0 && s * (x.c[i] - level) > 0 ? { stop: x.down(i, s) - s * 0.2 * x.atr[i], target: Number(friday[s > 0 ? 2 : 3]) } : null;
    });
  },
};
