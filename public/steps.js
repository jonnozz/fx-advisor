// Diễn giải từng bước bot đã làm cho người dùng xem. Lấy từ tham số và kết quả thật của công cụ, không phải lời bot tự kể.
const STAT_NAMES = {
  mark: 'giá mark', index: 'giá index', premium: 'premium', openInterest: 'open interest', topTraderAccounts: 'long/short theo tài khoản lớn',
  topTraderPositions: 'long/short theo vị thế lớn', globalAccounts: 'long/short toàn thị trường', takerVolume: 'lực mua/bán chủ động', basis: 'basis', funding: 'funding',
};
const sideName = (side) => (side === 'long' ? 'mua' : 'bán');

function signalLines({ market, nextBigNews, systems }) {
  const side = market.ema50vs200_4h === 'tăng' ? 'long' : 'short';
  const fresh = systems.filter((s) => s.signal?.status === 'vừa xuất hiện' && s.signal.advice.alert);
  return [
    `1. Kiểu thị trường: ${market.type} (ADX 4h ${market.adx4h}, từ 20 mới tính là có trend; EMA50/200 4h hướng ${market.ema50vs200_4h}).`,
    `2. Tin lớn sắp tới: ${nextBigNews ? `${nextBigNews.name} lúc ${nextBigNews.time}${nextBigNews.within4Hours ? ', trong 4 giờ nữa nên khuyên chờ' : ', còn xa'}` : 'không có trong lịch'}.`,
    `3. Xét 5 bộ luật (chiều ${sideName(side)}, theo hướng 4h):`,
    ...systems.map(({ system, frame, signal, filtersNow }) => {
      const name = `${system.split(':')[0]}, khung ${frame}`;
      if (signal) return `• ${name}: ${signal.status}, ${sideName(signal.side)} ở ${signal.entry}, stop ${signal.stop}, target ${signal.target}. ${signal.advice.note}`;
      const { met, missing } = filtersNow[side], total = met.length + missing.length;
      return `• ${name}: chưa có tín hiệu, đạt ${met.length}/${total} bộ lọc. ${missing.length ? `Thiếu: ${missing.join('; ')}.` : 'Đủ bộ lọc, còn chờ mẫu nến vào lệnh.'}`;
    }),
    fresh.length ? `4. Kết quả: có tín hiệu mới từ ${fresh.map((s) => s.system.split(':')[0]).join(', ')}.` : '4. Kết quả: không có tín hiệu mới nào đủ điều kiện, nên đứng ngoài.',
  ];
}

/** Trả về { title, lines } cho một lần gọi công cụ. */
export function describeStep(name, rawArgs, result, symbol) {
  let args = {};
  try { args = JSON.parse(rawArgs || '{}'); } catch { /* tham số hỏng thì công cụ đã báo lỗi trong result */ }
  const until = args.end ? ` tới ${String(args.end).replace('T', ' ')}` : ', mới nhất';
  const rows = () => Math.max(0, result.split('\n').length - 1);
  const failed = /^Lỗi đọc dữ liệu|^Không có skill|^Tham số/.test(result);
  const title = {
    get_signals: () => 'Kiểm tra 5 bộ luật vào lệnh',
    get_strategy_ranking: () => `Xem xếp hạng chiến lược ${symbol} và tín hiệu đang có`,
    get_candles: () => `Đọc ${rows()} nến ${args.interval} ${symbol}${args.indicators ? ' kèm chỉ báo' : ''}${until}`,
    get_stats: () => `Đọc ${STAT_NAMES[args.type] ?? args.type} ${symbol}${until}`,
    get_snapshot: () => `Xem giá đang chạy, funding, open interest của ${symbol}`,
    get_events: () => `Tra lịch tin kinh tế${args.from || args.to ? ` ${args.from ?? ''} đến ${args.to ?? 'nay'}` : ''}`,
    get_macro: () => 'Xem bối cảnh vĩ mô và các thị trường liên quan',
    get_news: () => `Đọc tin tức${args.keyword ? ` về ${args.keyword}` : ''}${args.from ? ` từ ${args.from}` : ' 2 ngày gần nhất'}`,
    read_strategies: () => `Tra ghi chú video${args.videos ? ` ${args.videos.map((v) => `#${v}`).join(', ')}` : ` ${args.keyword ?? `nhóm ${args.group}`}`}`,
    use_skill: () => `Dùng skill /${args.name}`,
  }[name]?.() ?? name;
  const newsLines = () => JSON.parse(result).news.slice(0, 8).map((n) => `• ${n.time.replace('T', ' ')} ${n.source}: ${n.title}`);
  const macroLines = () => {
    const { livePrices, series = [], funds = [] } = JSON.parse(result), pick = (name) => series.find((s) => s.name.startsWith(name));
    const trend = (s) => s && `• ${s.name}: ${s.latest.value}${s.unit === '%' ? '%' : ''}${s.monthBefore ? `, tháng trước ${s.monthBefore.value}` : ''}`;
    const inflation = pick('PCE lõi');
    return [
      ...['Lợi suất thực', 'Chỉ số USD', 'VIX'].map((n) => trend(pick(n))), inflation && `• PCE lõi Mỹ: ${inflation.yearPercent}% so với cùng kỳ (${inflation.period})`,
      ...funds.slice(0, 1).map((f) => `• ${f.name}: mua ròng ${f.net} hợp đồng (${f.date})`),
      `• 24h: ${livePrices.map((p) => `${p.name} ${p.change24hPercent > 0 ? '+' : ''}${p.change24hPercent}%`).join(', ')}`,
    ].filter(Boolean);
  };
  const rankingLines = () => {
    const { counts, signalsNow, ranking } = JSON.parse(result);
    return [
      `Backtest: ${Object.entries(counts).map(([name, n]) => `${n} ${name}`).join(', ')}.`,
      ...ranking.slice(0, 5).map((r) => `• ${r.name}, khung ${r.frame} (${r.verdictName}): thắng ${r.winRate}% trong ${r.trades} lệnh, hòa vốn cần ${r.breakeven}%, mất 1 kiếm về ${r.profitFactor}.`),
      signalsNow.length ? `Đang có tín hiệu: ${signalsNow.map((r) => `${r.name} ${r.frame} ${sideName(r.signal.side)} ở ${r.signal.entry}`).join('; ')}.` : 'Không chiến lược nào dùng được đang có tín hiệu mới.',
    ];
  };
  if (failed) return { title: `${title}: không được`, lines: [result.slice(0, 300)] };
  try {
    return { title, lines: name === 'get_signals' ? signalLines(JSON.parse(result)) : name === 'get_strategy_ranking' ? rankingLines() : name === 'get_news' ? newsLines() : name === 'get_macro' ? macroLines() : [] };
  } catch (err) {
    console.error(err);
    return { title, lines: [] };
  }
}
