// Interface của một nguồn chiến lược (một kênh dạy trade). Máy backtest, bảng xếp hạng và bot chỉ biết interface này, không biết kênh cụ thể.
// Cách thêm kênh: docs/providers.md.

/**
 * @typedef {object} Signal Một lần vào lệnh ở nến i, chỉ được dùng dữ liệu tới nến i.
 * @property {number} i vị trí nến
 * @property {1|-1} side 1 mua, -1 bán
 * @property {number} stop
 * @property {number} [limit] giá chờ khớp; bỏ trống là vào ở giá mở nến sau
 * @property {number} [target] giá chốt lời; hoặc dùng rr
 * @property {number} [rr] chốt lời theo bội số rủi ro
 * @property {ArrayLike<number>} [flip] thoát khi flip[j] trái chiều lệnh
 *
 * @typedef {object} Strategy
 * @property {string} id chữ thường và gạch nối, không trùng trong cùng kênh
 * @property {string} name
 * @property {number[]} videos số thứ tự video trong notes của kênh
 * @property {string} rules luật vào, stop, target nói gọn
 * @property {string[]} [frames] chỉ chạy các khung này; bỏ trống là mọi khung
 * @property {(x: ReturnType<import('../backtest/lib.js').createContext>) => Signal[]} signals
 *
 * @typedef {object} Video ghi chú một video, có n (số thứ tự), id (YouTube), name, summary, group
 *
 * @typedef {object} Provider
 * @property {string} id chữ thường, dùng làm tên thư mục và tiền tố của mã chiến lược
 * @property {string} name tên kênh
 * @property {string} url trang kênh hoặc playlist
 * @property {string} notes địa chỉ file JSON chứa Video[]
 * @property {Record<string, string>} groups mã nhóm video và ý nghĩa
 * @property {() => Promise<Strategy[]>} loadStrategies chỉ tải code khi cần
 */

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FRAMES = ['5m', '15m', '1h'];

function requireThat(ok, message) {
  if (!ok) throw new TypeError(message);
}
const isText = (value) => typeof value === 'string' && value.trim() !== '';

/** @param {Provider} provider */
export function defineProvider(provider) {
  const { id, name, url, notes, groups, loadStrategies } = provider;
  requireThat(ID.test(id), `Provider "${id}": id chỉ gồm chữ thường, số và gạch nối`);
  for (const [key, value] of Object.entries({ name, url, notes })) requireThat(isText(value), `Provider ${id}: thiếu ${key}`);
  requireThat(groups && typeof groups === 'object', `Provider ${id}: thiếu groups`);
  requireThat(typeof loadStrategies === 'function', `Provider ${id}: thiếu loadStrategies()`);
  return Object.freeze({ ...provider });
}

/** Kiểm tra danh sách chiến lược của một kênh, lỗi thì nói rõ chiến lược nào sai gì. */
export function checkStrategies(provider, strategies) {
  requireThat(Array.isArray(strategies) && strategies.length, `Provider ${provider.id}: chưa có chiến lược nào`);
  const seen = new Set();
  for (const { id, name, videos, rules, frames, signals } of strategies) {
    const where = `${provider.id}/${id}`;
    requireThat(ID.test(id), `${where}: id chỉ gồm chữ thường, số và gạch nối`);
    requireThat(!seen.has(id), `${where}: trùng id`);
    seen.add(id);
    requireThat(isText(name) && isText(rules), `${where}: thiếu name hoặc rules`);
    requireThat(Array.isArray(videos) && videos.length && videos.every(Number.isInteger), `${where}: videos phải là danh sách số video`);
    requireThat(frames === undefined || (Array.isArray(frames) && frames.length && frames.every((f) => FRAMES.includes(f))), `${where}: frames chỉ gồm ${FRAMES.join(', ')}`);
    requireThat(typeof signals === 'function', `${where}: thiếu signals(x)`);
  }
  return strategies;
}
