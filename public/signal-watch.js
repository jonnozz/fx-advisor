// Theo dõi tín hiệu khi app đang mở: tính lại mỗi khi có nến 5 phút mới đóng.
import { STREAMS, binance } from './market.js';
import { FILTER_NAMES, FRAMES, REGIME_NAMES, analyse, situation } from './signals.js';
import { STATS } from './system-stats.js';

const HISTORY = { '5m': 2500, '15m': 2500, '1h': 2500, '4h': 3000, '1d': 100 };
const FIVE_MIN = FRAMES['5m'];
const SEEN_KEY = 'fx-advisor-seen-signals';
const SITUATION_NAMES = { withTrend: 'thuận trend', againstTrend: 'ngược trend', sideways: 'thị trường đi ngang' };

/** Đổi chiến lược theo thị trường: bộ nào được báo và rủi ro bao nhiêu trong từng hoàn cảnh. */
export function advice(system, state) {
  if (state === 'againstTrend') return { alert: false, risk: 0, note: 'Ngược trend 4H: bỏ qua, backtest gần như không có lời.' };
  if (system.id === 5) return { alert: false, risk: state === 'sideways' ? 0.5 : 1, note: 'Chỉ hợp nơi phí rất thấp; với phí Binance bộ này lỗ.' };
  if (state === 'sideways') return { alert: true, risk: 0.5, note: 'Thị trường đi ngang, ít mẫu backtest: giảm nửa rủi ro.' };
  return { alert: true, risk: 1, note: 'Thuận trend 4H.' };
}

const price = (x) => Number(x.toFixed(2));
const vnTime = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

export function describeSignal({ system, trade }) {
  const state = situation(trade.regime, trade.side), { risk, note } = advice(system, state), s = STATS.systems[system.id][state];
  return [
    `**${trade.side > 0 ? 'LONG' : 'SHORT'} XAUUSDT** · Bộ ${system.id} · khung ${system.frame}`,
    `${system.name}`,
    `Vào khoảng ${price(trade.entry)} · Stop ${price(trade.stop)} · Target ${price(trade.target)} (${system.rr}R)`,
    `Rủi ro gợi ý: tối đa ${risk}% vốn. ${note}`,
    `Backtest khi ${SITUATION_NAMES[state]}: thắng ${s.winRate}% trong ${s.trades} lệnh, có thể thua ${s.longestLosingStreak} lệnh liên tiếp.`,
    `Tín hiệu lúc ${vnTime(trade.time)} (giờ VN).`,
  ].join('\n');
}

export function watchSignals(market, { onSignal, onUpdate }) {
  const candles = {};
  let latest = null, timer, stopped = false, running = null;

  async function update() {
    const { serverTime: now } = await binance('/fapi/v1/time');
    await Promise.all(Object.entries(FRAMES).map(async ([frame, step]) => {
      const stream = STREAMS.find((s) => s.name === `kline_${frame}`);
      candles[frame] ??= (await market.readRows(stream.name, HISTORY[frame])).rows;
      const last = candles[frame].at(-1)[0];
      if (last + 2 * step > now) return;
      const page = await binance(`${stream.path}&startTime=${last + 1}&limit=1500`);
      const fresh = page.filter((r) => stream.closed(r, now)).map(stream.row).filter((r) => r[0] > last);
      candles[frame] = [...candles[frame], ...fresh].slice(-HISTORY[frame]);
    }));
    latest = analyse(candles);
  }

  /** Các lần gọi cùng lúc dùng chung một lần tính. */
  const refresh = () => (running ??= update().finally(() => (running = null)));

  function announce() {
    const seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'));
    for (const { system, trades } of latest.systems) {
      const trade = trades.at(-1);
      if (trade?.status !== 'new' || !advice(system, situation(trade.regime, trade.side)).alert) continue;
      const key = `${system.id}:${trade.time}`;
      if (seen.has(key)) continue;
      seen.add(key);
      onSignal({ system, trade });
    }
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-50)));
  }

  async function tick() {
    try {
      await refresh();
      if (stopped) return;
      onUpdate({ regime: REGIME_NAMES[latest.regime], adx: latest.adx });
      announce();
    } catch (err) {
      console.error(err);
      if (!stopped) onUpdate(null);
    }
    if (!stopped) timer = setTimeout(tick, FIVE_MIN - (Date.now() % FIVE_MIN) + 4000);
  }
  tick();

  /** Bản tóm tắt cho DeepSeek. */
  async function report() {
    await refresh();
    return {
      time: vnTime(latest.time),
      price: latest.price,
      market: { type: REGIME_NAMES[latest.regime], adx4h: Number(latest.adx.toFixed(1)), ema50vs200_4h: latest.trend4h > 0 ? 'tăng' : 'giảm' },
      backtestPeriod: `${STATS.from} đến ${STATS.to}`,
      systems: latest.systems.map(({ system, trades, now }) => {
        const trade = trades.at(-1), live = trade && ['new', 'open'].includes(trade.status), state = trade && situation(trade.regime, trade.side);
        const side = latest.trend4h > 0 ? 1 : -1, 
          // Có lệnh thì dùng kiểu thị trường lúc ra tín hiệu, để khớp với tin đã báo.
          current = live ? state : situation(latest.regime, side);
        return {
          system: `Bộ ${system.id}: ${system.name}`,
          videos: system.videos,
          frame: system.frame,
          signal: live
            ? { status: trade.status === 'new' ? 'vừa xuất hiện' : 'đang chạy, đã vào từ trước', side: trade.side > 0 ? 'long' : 'short', time: vnTime(trade.time), entry: price(trade.entry), stop: price(trade.stop), target: price(trade.target), advice: advice(system, state) }
            : null,
          lastClosed: ((t) => t && { side: t.side > 0 ? 'long' : 'short', time: vnTime(t.time), result: t.status === 'won' ? 'thắng' : t.status === 'lost' ? 'thua' : 'hết hạn', r: Number(t.r.toFixed(2)) })(trades.findLast((t) => t.exitTime)),
          filtersNow: Object.fromEntries([1, -1].map((s) => [s > 0 ? 'long' : 'short', { met: now[s].passed.map((f) => FILTER_NAMES[f]), missing: now[s].missing.map((f) => FILTER_NAMES[f]) }])),
          backtestAll: STATS.systems[system.id].all,
          backtestForThisSituation: { situation: SITUATION_NAMES[current], ...STATS.systems[system.id][current] },
          last3Months: Object.entries(STATS.systems[system.id].months).slice(-3).map(([m, [n, w, r]]) => ({ month: m, trades: n, winRate: w, avgR: r })),
        };
      }),
    };
  }

  return { report, stop: () => { stopped = true; clearTimeout(timer); } };
}
