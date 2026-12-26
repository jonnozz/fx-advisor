import { doc, getDoc, getFirestore, runTransaction, updateDoc } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore-lite.js';
import { chunkSpan, chunkStart, mergeByTime, sync } from './market.js';

const FRESH_MS = 60_000;

// Cache trong trình duyệt. Lỗi cache (vd. chế độ ẩn danh) thì bỏ qua, đọc thẳng Firestore.
const cacheDb = new Promise((resolve) => {
  const req = indexedDB.open('fx-advisor-market', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('chunks');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => resolve(null);
});

async function cache(mode, run) {
  const db = await cacheDb;
  if (!db) return undefined;
  return new Promise((resolve) => {
    const req = run(db.transaction('chunks', mode).objectStore('chunks'));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(undefined);
  });
}
const cacheGet = (key) => cache('readonly', (s) => s.get(key));
const cachePut = (key, rows) => cache('readwrite', (s) => s.put(rows, key));

/** market: một mục của MARKETS trong market.js. */
export function openMarket(app, market) {
  const { symbol, streams } = market;
  // Vàng giữ key cũ để không phải tải lại phần đã cache.
  const cacheKey = (stream, start) => `${symbol === 'XAUUSDT' ? '' : `${symbol}/`}${stream}/${start}`;
  const db = getFirestore(app);
  const meta = doc(db, 'market', symbol);
  const chunkRef = (stream, start) => doc(db, 'market', symbol, stream, String(start));
  let cursors = {};
  let snapshot = null;
  let running = null;

  const store = {
    async getCursors() {
      const saved = (await getDoc(meta)).data()?.cursors;
      if (!saved) throw new Error('Firestore chưa có dữ liệu, chạy `npm run backfill` trước.');
      return (cursors = { ...saved });
    },
    async mergeRows(stream, start, rows) {
      const ref = chunkRef(stream, start);
      const merged = await runTransaction(db, async (tx) => {
        const old = (await tx.get(ref)).data();
        const all = mergeByTime(old ? JSON.parse(old.rows) : [], rows);
        tx.set(ref, { from: all[0][0], to: all.at(-1)[0], count: all.length, rows: JSON.stringify(all) });
        return all;
      });
      await cachePut(cacheKey(stream, start), merged);
    },
    async setCursor(stream, time) {
      await updateDoc(meta, { [`cursors.${stream}`]: time });
      cursors[stream] = time;
    },
    async setSnapshot(data) {
      await updateDoc(meta, { snapshot: data });
      snapshot = data;
    },
  };

  /** Bù phần thiếu từ Binance; bỏ qua nếu vừa làm trong 1 phút. */
  async function refresh() {
    if (snapshot && Date.now() - snapshot.time < FRESH_MS) return snapshot;
    running ??= sync(market, store).finally(() => (running = null));
    await running;
    return snapshot;
  }

  async function readChunk(stream, start) {
    const key = cacheKey(stream.name, start);
    const cached = await cacheGet(key);
    // Dùng được khi cache đã có tới dòng cuối mà khối này có thể có.
    const last = Math.min(cursors[stream.name], start + chunkSpan(stream) - stream.step);
    if (cached?.at(-1)[0] >= last) return cached;
    const data = (await getDoc(chunkRef(stream.name, start))).data();
    if (!data) return [];
    const rows = JSON.parse(data.rows);
    await cachePut(key, rows);
    return rows;
  }

  /** `count` dòng cuối tính tới `end` (ms), cũ trước mới sau. */
  async function readRows(name, count, end = Infinity) {
    const stream = streams.find((s) => s.name === name);
    let rows = [];
    let start = chunkStart(stream, Math.min(end, cursors[name]));
    while (rows.length < count && start + chunkSpan(stream) > stream.since) {
      const chunk = (await readChunk(stream, start)).filter((r) => r[0] <= end);
      if (!chunk.length && rows.length) break;
      rows = [...chunk, ...rows];
      start -= chunkSpan(stream);
    }
    return { fields: stream.fields, rows: rows.slice(-count) };
  }

  /** Toàn bộ dòng của một loại dữ liệu, tải nhiều khối cùng lúc. onProgress(số khối xong, tổng số khối). */
  async function readAll(name, onProgress = () => {}) {
    const stream = streams.find((s) => s.name === name), starts = [], chunks = [];
    for (let start = chunkStart(stream, stream.since); start <= cursors[name]; start += chunkSpan(stream)) starts.push(start);
    let next = 0, done = 0;
    onProgress(0, starts.length);
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < starts.length) {
        const i = next++;
        chunks[i] = await readChunk(stream, starts[i]);
        onProgress(++done, starts.length);
      }
    }));
    return chunks.flat();
  }

  return { refresh, readRows, readAll };
}
