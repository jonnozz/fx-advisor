// Màn hình backtest một chiến lược. Máy đang mở app tự đọc nến, tự chạy code chiến lược và tự vẽ.
import { loadNotes } from './providers/index.js';

const $ = (id) => document.getElementById(id);
const DAY = 86_400_000;
const HOUR = 3_600_000;
const PAGE = 40;
const money = (x) => `${x.toLocaleString('vi-VN', { maximumFractionDigits: Math.abs(x) < 100 ? 2 : 0 })} USDT`;
const signed = (x) => `${x > 0 ? '+' : ''}${money(x)}`;
const percent = (x) => `${x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
const number = (x) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const when = (ms) => new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const sum = (list) => list.reduce((a, b) => a + b, 0);
const ENDED = { won: 'chạm target', lost: 'chạm stop', closed: 'thoát theo luật hoặc hết hạn' };

function node(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.append(...children);
  return el;
}
function svg(tag, attributes, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

/** Vốn sau từng lệnh, mỗi lệnh rủi ro một phần trăm cố định của vốn lúc đó. */
export function growAccount(trades, capital, riskPercent) {
  let balance = capital, peak = capital, drawdown = 0;
  const steps = trades.map((trade) => {
    const profit = Math.max(-balance, (balance * riskPercent * trade.r) / 100);
    balance += profit;
    peak = Math.max(peak, balance);
    drawdown = Math.max(drawdown, 1 - balance / peak);
    return { trade, profit, balance };
  });
  return { steps, balance, drawdown: 100 * drawdown };
}

function equityChart(steps, capital, width) {
  const height = 220, [left, right, top, bottom] = [8, 8, 14, 24], values = [capital, ...steps.map((s) => s.balance)];
  const [low, high] = [Math.min(...values), Math.max(...values)], first = steps[0].trade.time, span = steps.at(-1).trade.exitTime - first || 1;
  const x = (t) => left + ((t - first) / span) * (width - left - right), y = (v) => top + ((high - v) / (high - low || 1)) * (height - top - bottom);
  const points = [[x(first), y(capital)], ...steps.map((s) => [x(s.trade.exitTime), y(s.balance)])];
  const cursor = svg('line', { class: 'cursor', y1: top, y2: height - bottom, visibility: 'hidden' }), dot = svg('circle', { class: 'dot', r: 4, visibility: 'hidden' });
  const chart = svg('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img', 'aria-label': `Vốn từ ${money(capital)} thành ${money(values.at(-1))}` },
    svg('line', { class: 'base', x1: left, x2: width - right, y1: y(capital), y2: y(capital) }),
    svg('polyline', { class: 'equity', points: points.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ') }),
    svg('text', { x: left, y: height - 6 }, new Date(first).toLocaleDateString('vi-VN')),
    svg('text', { x: width - right, y: height - 6, 'text-anchor': 'end' }, new Date(first + span).toLocaleDateString('vi-VN')),
    cursor, dot);
  const tip = node('p', 'note');
  const rest = `Đường ngang là vốn ban đầu ${money(capital)}. Rê hoặc chạm vào hình để xem từng thời điểm.`;
  tip.textContent = rest;
  chart.addEventListener('pointermove', (e) => {
    const box = chart.getBoundingClientRect(), at = ((e.clientX - box.left) / box.width) * width;
    let near = 1;
    for (let i = 1; i < points.length; i++) if (Math.abs(points[i][0] - at) < Math.abs(points[near][0] - at)) near = i;
    const { trade, balance, profit } = steps[near - 1];
    for (const [k, v] of [['x1', points[near][0]], ['x2', points[near][0]], ['visibility', 'visible']]) cursor.setAttribute(k, v);
    for (const [k, v] of [['cx', points[near][0]], ['cy', points[near][1]], ['visibility', 'visible']]) dot.setAttribute(k, v);
    tip.textContent = `${when(trade.exitTime)}: vốn ${money(balance)}, lệnh này ${signed(profit)}`;
  });
  chart.addEventListener('pointerleave', () => { for (const el of [cursor, dot]) el.setAttribute('visibility', 'hidden'); tip.textContent = rest; });
  return node('div', 'chart', chart, tip);
}

function monthTable(steps) {
  const months = Map.groupBy(steps, (s) => new Date(s.trade.time + 7 * HOUR).toISOString().slice(0, 7));
  const rows = [...months].reverse().map(([month, list]) => {
    const profit = sum(list.map((s) => s.profit)), wins = list.filter((s) => s.profit > 0).length;
    return node('tr', '', node('td', '', month.split('-').reverse().join('/')), node('td', '', String(list.length)), node('td', '', percent((100 * wins) / list.length)), node('td', profit < 0 ? 'down' : 'up', signed(profit)));
  });
  return node('details', '', node('summary', '', `Từng tháng (${rows.length})`), node('table', '', node('thead', '', node('tr', '', ...['Tháng', 'Lệnh', 'Thắng', 'Lời/lỗ'].map((t) => node('th', '', t)))), node('tbody', '', ...rows)));
}

/** Nến quanh một lệnh, kèm mức vào, stop, target và điểm thoát. */
function tradeChart(x, trade, width) {
  const indexAt = (time) => Math.round((time - x.t[0]) / x.frameMs);
  // Dữ liệu có thể thiếu vài nến nên dò lại từ vị trí ước lượng.
  const find = (time) => { let i = Math.min(x.n - 1, Math.max(0, indexAt(time))); while (i > 0 && x.t[i] > time) i--; while (i < x.n - 1 && x.t[i + 1] <= time) i++; return i; };
  const enter = find(trade.enterTime), leave = find(trade.exitTime - x.frameMs), from = Math.max(0, enter - 30), to = Math.min(x.n - 1, leave + 12), group = Math.ceil((to - from + 1) / Math.max(40, width / 6));
  const bars = [];
  for (let i = from; i <= to; i += group) {
    const end = Math.min(i + group - 1, to);
    bars.push({ open: x.o[i], close: x.c[end], high: Math.max(...x.h.subarray(i, end + 1)), low: Math.min(...x.l.subarray(i, end + 1)) });
  }
  const height = 260, side = 96, levels = [['Vào', trade.entry, 'entry'], ['Stop', trade.stop, 'stop'], ...(trade.target === undefined ? [] : [['Target', trade.target, 'target']]), ...(trade.status === 'closed' ? [['Ra', trade.exit, 'entry']] : [])];
  const high = Math.max(...bars.map((b) => b.high), ...levels.map((l) => l[1])), low = Math.min(...bars.map((b) => b.low), ...levels.map((l) => l[1]));
  const step = (width - side) / bars.length, y = (p) => 12 + ((high - p) / (high - low)) * (height - 24), at = (i) => (Math.floor((i - from) / group) + 0.5) * step;
  const candles = bars.flatMap((b, i) => {
    const cx = (i + 0.5) * step, up = b.close >= b.open, w = Math.max(1, step * 0.65), direction = up ? 'rise' : 'fall';
    return [svg('line', { class: direction, x1: cx, x2: cx, y1: y(b.high), y2: y(b.low) }), svg('rect', { class: direction, x: cx - w / 2, width: w, y: y(Math.max(b.open, b.close)), height: Math.max(1, Math.abs(y(b.open) - y(b.close))) })];
  });
  // Nhãn gần nhau thì đẩy xuống cho khỏi đè.
  let last = -Infinity;
  const lines = levels.toSorted((a, b) => b[1] - a[1]).flatMap(([name, value, className]) => {
    last = Math.max(y(value) + 4, last + 14);
    return [svg('line', { class: `level ${className}`, x1: at(enter), x2: width - side, y1: y(value), y2: y(value) }), svg('text', { x: width - side + 6, y: last }, `${name} ${number(value)}`)];
  });
  return node('div', 'chart', svg('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img', 'aria-label': `Nến quanh lệnh ${trade.side > 0 ? 'mua' : 'bán'} lúc ${when(trade.enterTime)}` },
    svg('rect', { class: 'held', x: at(enter) - step / 2, y: 0, width: Math.max(step, at(leave) - at(enter) + step), height }), ...candles, ...lines));
}

/** getMarket(symbol): kho nến của mã. */
export function createBacktestView({ getMarket }) {
  let turn = 0, state = null;

  function result() {
    const { x, signals, simulate, trendOnly } = state;
    const all = simulate(x, signals, $('test-trend').checked ? trendOnly(x) : undefined, $('test-fees').checked ? undefined : { taker: 0, maker: 0 }).filter((t) => t.exitTime);
    const days = Number($('test-period').value);
    return days ? all.filter((t) => t.time > x.t[x.n - 1] - days * DAY) : all;
  }

  function render() {
    if (!state) return;
    const body = $('test-body'), width = Math.max(280, body.clientWidth - 28), capital = Number($('test-capital').value), risk = Number($('test-risk').value);
    if (!(capital > 0) || !(risk > 0 && risk <= 100)) return body.replaceChildren(node('p', 'note', 'Nhập vốn lớn hơn 0 và rủi ro từ 0 tới 100%.'));
    const trades = result();
    if (!trades.length) return body.replaceChildren(node('p', 'note', 'Không có lệnh nào trong khoảng này.'));
    const { steps, balance, drawdown } = growAccount(trades, capital, risk), wins = trades.filter((t) => t.r > 0), gain = sum(wins.map((t) => t.r)), loss = -sum(trades.filter((t) => t.r <= 0).map((t) => t.r));
    let streak = 0, worst = 0;
    for (const t of trades) worst = Math.max(worst, (streak = t.r > 0 ? 0 : streak + 1));
    const facts = [
      ['Vốn cuối', money(balance)], ['Lời/lỗ', percent((100 * (balance - capital)) / capital)], ['Số lệnh', number(trades.length)], ['Tỉ lệ thắng', percent((100 * wins.length) / trades.length)],
      ['Mất 1 đồng kiếm về', loss ? number(gain / loss) : 'chưa thua lệnh nào'], ['Tụt vốn sâu nhất', percent(drawdown)], ['Thua liên tiếp nhiều nhất', `${worst} lệnh`],
    ];
    const list = node('div', 'trades'), detail = node('div'), more = node('button', 'quiet', 'Xem thêm lệnh cũ hơn'), newest = steps.toReversed();
    more.type = 'button';
    let shown = 0;
    const select = (step, row) => {
      const { trade } = step;
      for (const el of list.children) el.setAttribute('aria-pressed', String(el === row));
      detail.replaceChildren(
        node('p', '', node('b', '', `${trade.side > 0 ? 'Mua' : 'Bán'} lúc ${when(trade.enterTime)}`), `, ra lúc ${when(trade.exitTime)} ở ${number(trade.exit)}, ${ENDED[trade.status]}, ${signed(step.profit)}`),
        tradeChart(state.x, trade, width), node('p', 'note', 'Vùng tô nền là lúc đang giữ lệnh. Nến rỗng là tăng, nến đặc là giảm.'));
    };
    const showMore = () => {
      for (const step of newest.slice(shown, shown + PAGE)) {
        const { trade, profit } = step, row = node('button', '', node('span', '', when(trade.enterTime)), node('span', '', trade.side > 0 ? 'Mua' : 'Bán'), node('span', '', `${number(trade.entry)} → ${number(trade.exit)}`), node('span', profit < 0 ? 'down' : 'up', signed(profit)));
        row.type = 'button';
        row.addEventListener('click', () => { select(step, row); detail.scrollIntoView({ block: 'nearest' }); });
        list.append(row);
      }
      shown += PAGE;
      more.hidden = shown >= newest.length;
    };
    more.addEventListener('click', showMore);
    showMore();
    select(newest[0], list.firstChild);
    body.replaceChildren(node('dl', 'facts', ...facts.map(([k, v]) => node('div', '', node('dt', '', k), node('dd', '', v)))), equityChart(steps, capital, width), monthTable(steps), node('h3', '', 'Từng lệnh trên nến'), detail, list, more);
  }

  /** Luật và link tới video gốc. */
  async function showSource({ rules, videos, provider }, mine) {
    const show = (items) => $('test-rules').replaceChildren(`${rules} Nguồn: ${provider.name}, video `, ...items.flatMap((item, i) => (i ? [', ', item] : [item])), '.');
    show(videos.map((v) => `#${v}`));
    try {
      const notes = await loadNotes(provider);
      if (mine !== turn) return;
      show(videos.map((v) => {
        const video = notes.find((n) => n.n === v), link = node('a', '', `#${v}`);
        link.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`;
        link.title = video.title;
        link.target = '_blank';
        link.rel = 'noopener';
        return link;
      }));
    } catch (err) {
      console.error(err);
    }
  }

  async function open(symbol, row) {
    const mine = ++turn, note = (text) => { if (mine === turn) $('test-note').textContent = text; };
    state = null;
    $('board-browse').hidden = true;
    $('test').hidden = false;
    $('test-title').textContent = `${row.name} · ${symbol} ${row.frame}`;
    showSource(row, mine);
    $('test-body').replaceChildren();
    note('Đang tải nến…');
    try {
      const [{ FRAMES, trendOnly }, { createContext, simulate }] = await Promise.all([import('./backtest/league.js'), import('./backtest/lib.js')]);
      const market = getMarket(symbol), total = {}, finished = {};
      const load = (frame) => market.readAll(`kline_${frame}`, (done, all) => {
        [finished[frame], total[frame]] = [done, all];
        note(`Đang tải nến… ${Math.round((100 * sum(Object.values(finished))) / sum(Object.values(total)))}%`);
      });
      await market.refresh();
      const [candles, h4, daily] = await Promise.all([row.frame, '4h', '1d'].map(load));
      if (mine !== turn) return;
      note('Đang chạy backtest…');
      await new Promise((done) => setTimeout(done, 30)); // để màn hình kịp hiện dòng trên
      const started = performance.now(), x = createContext(FRAMES[row.frame], candles, h4, daily), signals = row.strategy.signals(x);
      if (mine !== turn) return;
      state = { x, signals, simulate, trendOnly };
      render();
      note(`Máy này vừa chạy code chiến lược trên ${number(candles.length)} nến trong ${number((performance.now() - started) / 1000)} giây. Kết quả quá khứ không bảo đảm tương lai.`);
    } catch (err) {
      console.error(err);
      note(`Chưa chạy được: ${err.message}. Quay lại rồi thử lại.`);
    }
  }

  function close() {
    turn++;
    state = null;
    $('test').hidden = true;
    $('board-browse').hidden = false;
  }

  for (const id of ['test-capital', 'test-risk', 'test-period', 'test-trend', 'test-fees']) $(id).addEventListener('change', render);
  $('test-back').addEventListener('click', close);
  let resized;
  window.addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => $('test').hidden || render(), 200); });
  return { open, close };
}
