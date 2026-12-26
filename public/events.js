// Lịch tin kinh tế và lý do các ngày vàng chạy mạnh (events.json, nhập tay).
const NAMES = { FOMC: 'Quyết định lãi suất Fed', CPI: 'CPI Mỹ', NFP: 'Việc làm Mỹ (NFP)' };
const SOON = 4 * 3600e3;

let events;
export const loadEvents = () =>
  (events ??= fetch('events.json').then((r) => {
    if (r.ok) return r.json();
    throw new Error('không tải được lịch sự kiện');
  }).catch((err) => { events = undefined; throw err; }));

/** Tin Mỹ lớn sắp tới. BOJ và ECB không tính vì backtest cho thấy vàng phản ứng gần như ngày thường. */
export async function nextNews(now) {
  const next = (await loadEvents()).events.find((e) => NAMES[e.type] && Date.parse(e.time) > now);
  return next ? { name: NAMES[next.type], time: Date.parse(next.time), soon: Date.parse(next.time) - now <= SOON } : null;
}
