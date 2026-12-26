// API /futures/data của Binance chỉ giữ 30 ngày. Phần cũ hơn lấy từ kho file theo ngày của Binance.
const ARCHIVE = 'https://data.binance.vision/data/futures/um/daily/metrics';
const DAY = 86_400_000;
const days = new Map();

/** File zip của Binance luôn chỉ có một file CSV bên trong. */
async function unzipSingle(buffer) {
  const view = new DataView(buffer);
  const directory = view.getUint32(buffer.byteLength - 22 + 16, true);
  const size = view.getUint32(directory + 20, true);
  const header = view.getUint32(directory + 42, true);
  const start = header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true);
  const data = new Blob([buffer.slice(start, start + size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(data).text();
}

async function loadDay(symbol, day) {
  const date = new Date(day).toISOString().slice(0, 10);
  const res = await fetch(`${ARCHIVE}/${symbol}/${symbol}-metrics-${date}.zip`);
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`Kho lịch sử Binance lỗi ${res.status}`);
  const [head, ...lines] = (await unzipSingle(await res.arrayBuffer())).trim().split('\n');
  const names = head.trim().split(',');
  return lines.map((line) => {
    const row = Object.fromEntries(line.trim().split(',').map((v, i) => [names[i], v]));
    return { ...row, time: Date.parse(`${row.create_time.replace(' ', 'T')}Z`) };
  });
}

/** Các dòng trong [from, end]. Bốn loại số liệu dùng chung một file nên giữ lại kết quả đã tải. */
export async function archiveRows(symbol, from, end) {
  const pages = [];
  for (let day = Math.floor(from / DAY) * DAY; day <= end; day += DAY) {
    const key = `${symbol}/${day}`;
    if (!days.has(key)) {
      const page = loadDay(symbol, day);
      page.catch(() => days.delete(key));
      days.set(key, page);
    }
    pages.push(days.get(key));
  }
  return (await Promise.all(pages)).flat().filter((r) => r.time >= from && r.time <= end);
}
