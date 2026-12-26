// Số liệu vĩ mô (FRED), vị thế quỹ đầu cơ (CFTC) và tin tức. Dùng bởi sync-events.mjs.
export async function get(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; calendar-fetch)' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw Object.assign(new Error(`${new URL(url).host} lỗi ${res.status}`), { status: res.status });
  return res.text();
}

// kind: level = giữ nguyên số; index = chỉ số giá/doanh số, đổi ra % so với tháng trước và cùng kỳ.
const SERIES = [
  ['DFII10', 'Lợi suất thực 10 năm Mỹ', '%', 'level'], ['DGS10', 'Lợi suất trái phiếu Mỹ 10 năm', '%', 'level'], ['DGS2', 'Lợi suất trái phiếu Mỹ 2 năm', '%', 'level'],
  ['T10YIE', 'Lạm phát kỳ vọng 10 năm', '%', 'level'], ['DTWEXBGS', 'Chỉ số USD (rộng, Fed)', 'điểm', 'level'], ['VIXCLS', 'VIX, độ sợ hãi chứng khoán Mỹ', 'điểm', 'level'],
  ['DFF', 'Lãi suất Fed thực tế', '%', 'level'], ['WALCL', 'Bảng cân đối Fed', 'triệu USD', 'level'], ['ICSA', 'Đơn xin trợ cấp thất nghiệp tuần', 'đơn', 'level'],
  ['UNRATE', 'Tỉ lệ thất nghiệp Mỹ', '%', 'level'], ['JTSJOL', 'Việc làm đang tuyển (JOLTS)', 'nghìn', 'level'], ['UMCSENT', 'Niềm tin tiêu dùng Michigan', 'điểm', 'level'],
  ['A191RL1Q225SBEA', 'Tăng trưởng GDP Mỹ (quý, quy năm)', '%', 'level'],
  ['CPILFESL', 'CPI lõi Mỹ', '', 'index'], ['PCEPI', 'PCE Mỹ', '', 'index'], ['PCEPILFE', 'PCE lõi Mỹ', '', 'index'], ['PPIFIS', 'PPI Mỹ', '', 'index'], ['RSAFS', 'Doanh số bán lẻ Mỹ', '', 'index'],
];
const round = (x, d = 2) => Number(x.toFixed(d));

async function fredSeries([id, name, unit, kind]) {
  const from = new Date(Date.now() - 550 * 86_400_000).toISOString().slice(0, 10);
  const rows = (await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${from}`)).trim().split('\n').slice(1).map((l) => l.trim().split(',')).filter(([, v]) => v && v !== '.').map(([date, v]) => ({ date, value: Number(v) }));
  const last = rows.at(-1);
  if (!last) throw new Error(`FRED không có ${id}`);
  if (kind === 'index') {
    const at = (back) => { const d = new Date(last.date); d.setUTCMonth(d.getUTCMonth() - back); return rows.find((r) => r.date === d.toISOString().slice(0, 10))?.value; };
    const change = (a, b) => (a && b ? round((a / b - 1) * 100, 1) : null);
    return { name, period: last.date.slice(0, 7), monthPercent: change(last.value, at(1)), previousMonthPercent: change(at(1), at(2)), yearPercent: change(last.value, at(12)) };
  }
  // Gần nhất với mốc 7 và 30 ngày trước, để biết đang lên hay xuống.
  const before = (days) => rows.findLast((r) => Date.parse(r.date) <= Date.parse(last.date) - days * 86_400_000);
  const pick = (r) => r && { date: r.date, value: r.value };
  return { name, unit, latest: pick(last), previous: pick(rows.at(-2)), weekBefore: pick(before(7)), monthBefore: pick(before(30)) };
}

/** Vị thế quỹ đầu cơ (managed money) trên hợp đồng vàng, bạc COMEX, CFTC công bố hằng tuần. */
async function positions() {
  const lines = (await get('https://www.cftc.gov/dea/newcot/f_disagg.txt')).split('\n');
  return [['088691', 'vàng'], ['084691', 'bạc']].flatMap(([code, name]) => {
    const row = lines.map((l) => l.split(',').map((v) => v.replaceAll('"', '').trim())).find((r) => r[3] === code);
    if (!row) return [];
    const [open, long, short] = [7, 13, 14].map((i) => Number(row[i]));
    return [{ name: `Quỹ đầu cơ hợp đồng ${name} COMEX`, date: row[2], long, short, net: long - short, openInterest: open }];
  });
}

export async function readMacro(attempt) {
  const [series, funds] = await Promise.all([
    Promise.all(SERIES.map((s) => attempt(`FRED ${s[0]}`, async () => [await fredSeries(s)]))),
    attempt('CFTC', positions),
  ]);
  return { series: series.flat(), funds };
}

// ---------- tin tức ----------
const google = (topic, query) => ({ topic, google: true, url: `https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=${encodeURIComponent(`${query} when:1d`)}` });
const cnbc = (id) => `https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=${id}`;
const FEEDS = [
  google('vàng', '"gold price" OR "gold prices" OR bullion'),
  google('quỹ và ngân hàng trung ương mua vàng', '"gold ETF" OR "gold reserves" OR "central bank gold"'),
  google('Fed', '"Federal Reserve" OR FOMC OR "Fed chair"'),
  google('lạm phát, việc làm, tăng trưởng', 'inflation OR payrolls OR "jobless claims" OR GDP economy data'),
  google('USD, trái phiếu', '"Treasury yields" OR "US dollar index"'),
  google('ngân hàng trung ương khác', '"Bank of Japan" OR ECB OR "Bank of England" OR PBOC rate'),
  google('Trung Đông', 'Iran OR Israel OR Houthi OR Hormuz'),
  google('Nga, Ukraine', 'Russia Ukraine war'),
  google('thương mại, Trung Quốc', 'tariffs OR "trade war" OR "export controls" OR Taiwan'),
  google('dầu', '"oil prices" OR OPEC'),
  google('chính sách Mỹ', 'Trump economy OR "government shutdown" OR "debt ceiling" OR Treasury'),
  google('Trung Quốc, châu Á', 'China economy OR yuan OR "Japan economy"'),
  google('crypto', 'bitcoin price OR "bitcoin ETF" OR crypto regulation'),
  { topic: 'crypto', source: 'Cointelegraph', url: 'https://cointelegraph.com/rss' },
  { topic: 'dầu', source: 'OilPrice', url: 'https://oilprice.com/rss/main' },
  { topic: 'Fed', source: 'Fed', url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { topic: 'Fed', source: 'Phát biểu Fed', url: 'https://www.federalreserve.gov/feeds/speeches.xml' },
  { topic: 'ngân hàng trung ương khác', source: 'ECB', url: 'https://www.ecb.europa.eu/rss/press.html' },
  { topic: 'ngân hàng trung ương khác', source: 'BOJ', url: 'https://www.boj.or.jp/en/rss/whatsnew.xml' },
  { topic: 'thị trường', source: 'investingLive', url: 'https://investinglive.com/feed/' },
  { topic: 'thị trường', source: 'CNBC', url: cnbc(20910258) },
  { topic: 'thị trường', source: 'WSJ', url: 'https://feeds.content.dowjones.io/public/rss/RSSMarketsMain' },
  { topic: 'thị trường', source: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },
  { topic: 'thế giới', source: 'CNBC', url: cnbc(100727362) },
  { topic: 'thế giới', source: 'BBC', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { topic: 'thế giới', source: 'BBC', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { topic: 'thế giới', source: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
];

const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' ').replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export async function readItems(url) {
  const xml = await get(url);
  const field = (item, name) => decode(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
  return xml.split(/<item[ >]/).slice(1).map((item) => ({ time: Date.parse(field(item, 'pubDate') || field(item, 'dc:date')), title: field(item, 'title'), summary: field(item, 'description').slice(0, 200), link: field(item, 'link'), source: field(item, 'source') }))
    .filter((n) => n.title && n.time);
}

async function readFeed(feed) {
  const items = await readItems(feed.url);
  if (!items.length) throw new Error('không có tin');
  const recent = items.filter((n) => Date.now() - n.time < 3 * 86_400_000 && n.time <= Date.now() + 60_000).sort((a, b) => b.time - a.time);
  // Google News: link và mô tả rất dài mà không có nội dung, chỉ giữ tiêu đề và tên báo.
  if (feed.google) return recent.slice(0, 30).map(({ time, title, source }) => ({ time, topic: feed.topic, source, title: title.endsWith(` - ${source}`) ? title.slice(0, -source.length - 3) : title }));
  return recent.map((n) => ({ ...n, topic: feed.topic, source: feed.source }));
}

export const readNews = async (attempt) => (await Promise.all(FEEDS.map((f) => attempt(`Tin ${f.source ?? `Google/${f.topic}`}`, () => readFeed(f))))).flat();
