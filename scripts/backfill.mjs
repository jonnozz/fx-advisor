// Nạp lịch sử vào Firestore. Dùng: npm run backfill -- BTCUSDT (bỏ trống = XAUUSDT). Dừng giữa chừng thì chạy lại, nó tiếp tục từ mốc đã lưu.
import { api, projectId } from './google.mjs';
import { MARKETS, mergeByTime, sync } from '../public/market.js';

const market = MARKETS[process.argv[2] ?? 'XAUUSDT'];
if (!market) throw new Error(`Chỉ có: ${Object.keys(MARKETS).join(', ')}`);

const host = process.env.FIRESTORE_EMULATOR_HOST;
const root = `${host ? `http://${host}` : 'https://firestore.googleapis.com'}/v1/projects/${projectId}/databases/(default)/documents/market/${market.symbol}`;

const encode = (v) => {
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: encodeFields(v) } };
};
const encodeFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encode(v)]));

const get = (url) => api('GET', url).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
const patch = (url, data, masks = []) =>
  api('PATCH', `${url}?${masks.map((m) => `updateMask.fieldPaths=${m}`).join('&')}`, { fields: encodeFields(data) });

let total = 0;
const store = {
  async getCursors() {
    const cursors = (await get(root))?.fields?.cursors?.mapValue.fields ?? {};
    return Object.fromEntries(Object.entries(cursors).map(([k, v]) => [k, Number(v.integerValue)]));
  },
  async mergeRows(stream, start, rows) {
    const url = `${root}/${stream}/${start}`;
    const old = await get(url);
    const merged = mergeByTime(old ? JSON.parse(old.fields.rows.stringValue) : [], rows);
    await patch(url, { from: merged[0][0], to: merged.at(-1)[0], count: merged.length, rows: JSON.stringify(merged) });
    total += rows.length;
  },
  setCursor: (stream, time) => patch(root, { cursors: { [stream]: time } }, [`cursors.${stream}`]),
  setSnapshot: (snapshot) => patch(root, { snapshot }, ['snapshot']),
};

await patch(root, { fields: Object.fromEntries(market.streams.map((s) => [s.name, s.fields])) }, ['fields']);
await sync(market, store, { onProgress: (name, n) => console.log(`${name}: +${n}`) });
console.log(`Xong ${market.symbol}, đã lưu ${total} dòng.`);
