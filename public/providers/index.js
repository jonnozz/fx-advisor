// Danh sách kênh. Thêm kênh mới: tạo thư mục theo interface trong provider.js rồi thêm một dòng vào đây.
import { checkStrategies } from './provider.js';
import tradinglab from './tradinglab/index.js';

/** @type {import('./provider.js').Provider[]} */
export const PROVIDERS = [tradinglab];

export const providerOf = (id) => PROVIDERS.find((p) => p.id === id);

const strategies = new Map(), notes = new Map();
function once(cache, key, load) {
  if (!cache.has(key)) cache.set(key, load().catch((err) => { cache.delete(key); throw err; }));
  return cache.get(key);
}

/** Chiến lược của mọi kênh. id có dạng kênh/chiến-lược để không trùng giữa các kênh; provider là kênh sở hữu. */
export async function loadStrategies(providers = PROVIDERS) {
  const lists = await Promise.all(providers.map((provider) => once(strategies, provider.id, async () =>
    checkStrategies(provider, await provider.loadStrategies()).map((s) => ({ ...s, id: `${provider.id}/${s.id}`, provider })))));
  return lists.flat();
}

/** Ghi chú video của một kênh. */
export const loadNotes = (provider) => once(notes, provider.id, async () => {
  const res = await fetch(provider.notes);
  if (!res.ok) throw new Error(`không tải được ghi chú của ${provider.name}`);
  return res.json();
});
