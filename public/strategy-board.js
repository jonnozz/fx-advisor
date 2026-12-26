// Màn hình xếp hạng chiến lược của mã đang chọn.
import { createBacktestView } from './backtest-view.js';
import { readRanking } from './strategy-ranking.js';

const $ = (id) => document.getElementById(id);
const number = (x) => x?.toLocaleString('vi-VN') ?? '∞';
const day = (ms) => new Date(ms).toLocaleDateString('vi-VN');

function element(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.append(...children);
  return el;
}

function card(row, onTest) {
  const { signal } = row, box = element('div', 'card strategy');
  const videos = row.videos.map((v) => `#${v}`).join(', ');
  box.append(
    element('b', '', `${row.name} · ${row.frame}`),
    element('span', `verdict ${row.verdict}`, row.verdictName),
    element('p', '', `Thắng ${row.winRate ?? 0}% trong ${number(row.trades)} lệnh${row.breakeven === null ? '' : `, cần trên ${row.breakeven}% mới hòa vốn`}. Cứ mất 1 đồng thì kiếm về ${number(row.profitFactor)} đồng.`),
  );
  if (signal) box.append(element('p', `now ${signal.side}`, `${signal.side === 'long' ? 'Mua' : 'Bán'} ở ${signal.entry}, stop ${signal.stop}, ${signal.target === null ? 'thoát khi chỉ báo đổi chiều' : `target ${signal.target}`} (${signal.status})`));
  const test = element('button', 'quiet', 'Xem backtest');
  test.type = 'button';
  test.addEventListener('click', () => onTest(row));
  box.append(test, element('details', '', element('summary', '', 'Luật và video'), element('p', '', row.rules), element('p', '', `Video ${videos}. 90 ngày gần nhất: ${row.last90Days.trades} lệnh, thắng ${row.last90Days.winRate ?? 0}%. Dữ liệu từ ${day(row.from)}.`)));
  return box;
}

/** getMarket(symbol): kho nến của mã. */
export function createStrategyBoard({ getSymbol, getMarket }) {
  let report = null, sorts, opening = 0, shownSymbol;
  const view = createBacktestView({ getMarket }), toCard = (row) => card(row, (r) => view.open(shownSymbol, r));

  function render() {
    const [good, rest] = [[], []];
    for (const row of report.rows.toSorted(sorts[$('board-sort').value])) (['good', 'watch'].includes(row.verdict) ? good : rest).push(row);
    const more = element('details', '', element('summary', '', `Không dùng: lỗ sau phí hoặc quá ít lệnh (${rest.length})`));
    more.addEventListener('toggle', () => more.childElementCount === 1 && more.append(...rest.map(toCard)));
    $('board-list').replaceChildren(...good.map(toCard), more);
  }

  async function open() {
    const symbol = getSymbol(), turn = ++opening;
    shownSymbol = symbol;
    view.close();
    $('board-title').textContent = `Xếp hạng chiến lược ${symbol}`;
    $('board-note').textContent = 'Đang tính…';
    $('board-list').replaceChildren();
    $('board-sort').disabled = true;
    $('board').showModal();
    try {
      const { byProfit, byWinRate } = await import('./strategies/league.js'), loaded = await readRanking(symbol, getMarket(symbol));
      if (turn !== opening) return;
      [report, sorts] = [loaded, { profit: byProfit, winRate: byWinRate }];
      const { followWinRate: f } = report, count = new Set(report.rows.map((r) => r.id)).size, videos = new Set(report.rows.flatMap((r) => r.videos)).size;
      $('board-note').textContent = `${count} chiến lược code từ ${videos} video, chạy trên nến thật tới ${day(report.to)}, đã trừ phí Binance, chỉ lấy lệnh thuận trend 4H. ` +
        `Tỉ lệ thắng cao chưa chắc có lời: thử mỗi tháng theo 3 chiến lược thắng nhiều nhất 90 ngày trước đó thì mất 1 đồng chỉ kiếm về ${number(f.profitFactor)} đồng.`;
      $('board-sort').disabled = false;
      render();
    } catch (err) {
      console.error(err);
      if (turn === opening) $('board-note').textContent = `Chưa tải được bảng xếp hạng: ${err.message}. Đóng rồi mở lại để thử.`;
    }
  }

  $('board-sort').addEventListener('change', render);
  $('board-close').addEventListener('click', () => $('board').close());
  // Esc khi đang xem backtest thì về bảng xếp hạng.
  $('board').addEventListener('cancel', (e) => {
    if ($('test').hidden) return;
    e.preventDefault();
    view.close();
  });
  $('board').addEventListener('close', () => view.close());
  return { open };
}
