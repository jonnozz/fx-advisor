// Màn hình xếp hạng: mọi chiến lược, từng khung, test bao nhiêu lệnh, kết quả ra sao. Bấm một dòng để xem backtest.
import { createBacktestView } from './backtest-view.js';
import { PROVIDERS } from './providers/index.js';
import { readRanking } from './strategy-ranking.js';

const $ = (id) => document.getElementById(id);
const NAMES = { XAUUSDT: 'Vàng', BTCUSDT: 'BTC' };
const number = (x) => x?.toLocaleString('vi-VN') ?? '–';
const day = (ms) => new Date(ms).toLocaleDateString('vi-VN');
const usable = (row) => ['good', 'watch'].includes(row.verdict);

function element(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.append(...children);
  return el;
}

function signalText({ side, entry, stop, target, status }) {
  return `${side === 'long' ? 'Mua' : 'Bán'} ở ${entry}, stop ${stop}, ${target === null ? 'thoát khi chỉ báo đổi chiều' : `target ${target}`} (${status})`;
}

/** getSymbol(): mã đang chọn trong chat. getMarket(symbol): kho nến của mã. */
export function createStrategyBoard({ getSymbol, getMarket }) {
  const reports = {}, view = createBacktestView({ getMarket });
  let symbol, sorts, provider = '', turn = 0; // provider trống là mọi kênh

  function tableRow(row) {
    const open = element('button', 'quiet', row.name), name = element('td', '', open);
    open.type = 'button';
    open.title = 'Xem backtest';
    name.append(element('small', 'source', `${row.provider.name} ${row.videos.map((v) => `#${v}`).join(' ')}`));
    if (row.signal) name.append(element('small', 'now', signalText(row.signal)));
    const tr = element('tr', row.verdict, name, ...[row.frame, number(row.trades), row.trades ? `${row.winRate}%` : '–', row.breakeven === null ? '–' : `${row.breakeven}%`, number(row.profitFactor), row.verdictName].map((text) => element('td', '', text)));
    tr.addEventListener('click', () => view.open(symbol, row));
    return tr;
  }

  function render() {
    const report = reports[symbol];
    for (const [group, value] of [['board-symbols', symbol], ['board-providers', provider]]) for (const button of $(group).children) button.setAttribute('aria-pressed', String(button.value === value));
    describeProvider(report);
    $('board-list').replaceChildren();
    $('board-count').textContent = '';
    if (!report) return;
    const word = $('board-search').value.trim().toLowerCase(), frame = $('board-frame').value, only = $('board-usable').checked;
    const rows = report.rows.filter((r) => (!provider || r.provider.id === provider) && (!frame || r.frame === frame) && (!only || usable(r)) && (!word || `${r.name} ${r.videos.map((v) => `#${v}`).join(' ')}`.toLowerCase().includes(word))).sort(sorts[$('board-sort').value]);
    $('board-count').textContent = `${NAMES[symbol]}: ${rows.length} dòng, tổng ${number(rows.reduce((total, r) => total + r.trades, 0))} lệnh đã test. Bấm vào một dòng để xem từng lệnh.`;
    $('board-list').append(element('table', '',
      element('thead', '', element('tr', '', ...['Chiến lược', 'Khung', 'Số lệnh', 'Thắng', 'Cần để hòa vốn', 'Mất 1 kiếm về', 'Kết luận'].map((t) => element('th', '', t)))),
      element('tbody', '', ...rows.map(tableRow))));
  }

  /** Mỗi kênh đóng góp bao nhiêu và bao nhiêu con dùng được với mã đang xem. */
  function describeProvider(report) {
    $('board-provider').replaceChildren(...PROVIDERS.filter((p) => !provider || p.id === provider).map((p) => {
      const rows = report?.rows.filter((r) => r.provider.id === p.id), link = element('a', '', p.name);
      [link.href, link.target, link.rel] = [p.url, '_blank', 'noopener'];
      if (!rows) return element('p', 'note', link);
      const good = rows.filter(usable), size = (list, pick) => new Set(list.flatMap(pick)).size;
      return element('p', 'note', link, `: ${size(rows, (r) => r.id)} chiến lược từ ${size(rows, (r) => r.videos)} video, ${size(good, (r) => r.id)} chiến lược dùng được với ${NAMES[symbol]}.`);
    }));
  }

  function describe({ frames = [], to, followWinRate }) {
    $('board-note').textContent = `Mỗi chiến lược chạy trên từng khung của ${NAMES[symbol]}: ` +
      `${frames.map((f) => `${f.frame} có ${number(f.candles)} nến từ ${day(f.from)}`).join(', ')}, tới ${day(to)}. Đã trừ phí Binance, chỉ lấy lệnh thuận trend 4H. ` +
      `Thắng nhiều chưa chắc lời: mỗi tháng theo 3 chiến lược thắng nhiều nhất thì mất 1 đồng chỉ kiếm về ${number(followWinRate.profitFactor)}.`;
  }

  async function select(name) {
    const mine = ++turn;
    symbol = name;
    view.close();
    render();
    if (reports[name]) describe(reports[name]);
    else $('board-note').textContent = 'Đang tính…';
    try {
      const { byProfit, byWinRate } = await import('./backtest/league.js'), report = await readRanking(name, getMarket(name));
      sorts = { profit: byProfit, winRate: byWinRate, trades: (a, b) => b.trades - a.trades, name: (a, b) => a.name.localeCompare(b.name, 'vi') };
      reports[name] = report;
      if (mine !== turn) return;
      describe(report);
      render();
    } catch (err) {
      console.error(err);
      if (mine === turn) $('board-note').textContent = `Chưa tải được bảng xếp hạng: ${err.message}. Bấm lại vào tên mã để thử.`;
    }
  }

  for (const button of $('board-symbols').children) button.addEventListener('click', () => select(button.value));
  for (const { id, name } of [{ id: '', name: 'Tất cả kênh' }, ...PROVIDERS]) {
    const button = element('button', '', name);
    [button.type, button.value] = ['button', id];
    button.addEventListener('click', () => { provider = id; render(); });
    $('board-providers').append(button);
  }
  for (const id of ['board-search', 'board-frame', 'board-usable', 'board-sort']) $(id).addEventListener('input', render);
  $('board-close').addEventListener('click', () => $('board').close());
  // Esc khi đang xem backtest thì về bảng xếp hạng.
  $('board').addEventListener('cancel', (e) => {
    if ($('test').hidden) return;
    e.preventDefault();
    view.close();
  });
  $('board').addEventListener('close', () => view.close());
  return { open() { $('board').showModal(); select(getSymbol()); } };
}
