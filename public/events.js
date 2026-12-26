// Lịch tin, kết quả và tin tức. scripts/sync-events.mjs cập nhật vào Firestore mỗi 30 phút;
// riêng CPI, việc làm Mỹ và tiêu đề CNBC thì app lấy thẳng từ nguồn để không phải chờ.
import { doc, getDoc, getFirestore } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore-lite.js';
import { UNITS, blsActual, fetchBls } from './releases.js';

const NAMES = { FOMC: 'Quyết định lãi suất Fed', CPI: 'CPI Mỹ', NFP: 'Việc làm Mỹ (NFP)' };
const ALERTS = { ...NAMES, ECB: 'Quyết định lãi suất ECB' }; // báo ngay khi có kết quả
const SOON = 4 * 3600e3;
const MIN = 60_000;
const DAY = 1440 * MIN;
const CACHE_MS = 5 * MIN;
const WATCH_MS = 30 * MIN;
// Giây thứ mấy sau giờ công bố thì hỏi BLS. Ít lần vì BLS cho 25 lượt/ngày mỗi mạng.
const BLS_TRIES = [2, 8, 15, 25, 40, 60, 90, 120, 180, 240, 330, 450, 600, 900, 1500].map((s) => s * 1000);

let db, calendar, loadedAt = 0, loading;
const live = new Map(); // kết quả app tự lấy, dùng tới khi Firestore có
const keyOf = (e) => `${e.type}|${e.time}`;
const done = (e) => e.actual !== undefined || !!e.result;

export const connectEvents = (app) => (db = getFirestore(app));

async function readDoc(name) {
  const data = (await getDoc(doc(db, 'events', name))).data();
  return data && JSON.parse(data.json);
}

export async function loadEvents({ force = false } = {}) {
  if (force || !calendar || Date.now() - loadedAt > CACHE_MS) {
    loading ??= readDoc('calendar').then((data) => {
      if (!data) throw new Error('chưa có lịch sự kiện');
      calendar = data;
      loadedAt = Date.now();
    }).finally(() => (loading = null));
    await loading.catch((err) => { if (!calendar) throw err; console.error(err); });
  }
  return { ...calendar, events: calendar.events.map((e) => (done(e) ? e : { ...e, ...live.get(keyOf(e)) })) };
}

/** Tin Mỹ lớn sắp tới. BOJ và ECB không tính vì backtest cho thấy vàng phản ứng gần như ngày thường. */
export async function nextNews(now) {
  const next = (await loadEvents()).events.find((e) => NAMES[e.type] && Date.parse(e.time) > now);
  return next ? { name: NAMES[next.type], time: Date.parse(next.time), forecast: next.forecast, unit: next.unit, soon: Date.parse(next.time) - now <= SOON } : null;
}

async function fetchResult(event) {
  if (!UNITS[event.type]) return done((await loadEvents({ force: true })).events.find((e) => keyOf(e) === keyOf(event)) ?? {});
  const actual = blsActual(event.type, await fetchBls(event.type), event.time);
  if (actual === undefined) return false;
  live.set(keyOf(event), { actual, unit: UNITS[event.type] });
  return true;
}

const show = (value) => String(value).replace('.', ',');
export function describeRelease({ type, actual, forecast, unit, result }) {
  if (!UNITS[type]) return `**Tin vừa ra: ${ALERTS[type]}**\n${result}${forecast ? ` (dự báo ${forecast})` : ''}.\nGiá thường giật mạnh trong 1 giờ đầu, chưa nên vào vội.`;
  const lines = [`**Tin vừa ra: ${NAMES[type]}**`, `Kết quả ${show(actual)} ${unit}${forecast === undefined ? ', chưa có số dự báo để so' : `, dự báo ${show(forecast)}`}.`];
  if (forecast !== undefined) {
    lines.push(actual === forecast ? 'Đúng như dự báo.' : `${actual < forecast ? 'Thấp' : 'Cao'} hơn dự báo: năm qua, những lần như vậy vàng thường ${actual < forecast ? 'tăng' : 'giảm'} trong giờ đầu. Mẫu còn ít, không chắc lần này cũng vậy.`);
  }
  return [...lines, 'Giá thường giật mạnh trong 1 giờ đầu, chưa nên vào vội.'].join('\n');
}

/** Đợi tới giờ công bố rồi lấy kết quả ngay. onRelease(event) khi có. Trả về hàm dừng. */
export function watchReleases(onRelease) {
  let stopped = false, timer;
  const tried = new Map();
  async function tick() {
    let wait = MIN;
    try {
      const now = Date.now(), { events } = await loadEvents();
      for (const event of events) {
        const passed = now - Date.parse(event.time), key = keyOf(event);
        if (!ALERTS[event.type] || passed < -2 * MIN || passed > WATCH_MS) continue;
        if (done(event)) {
          if (!stopped && tried.get(key) !== 'done') onRelease(event);
          tried.set(key, 'done');
          continue;
        }
        wait = 1000;
        const count = tried.get(key) ?? 0;
        const due = !UNITS[event.type] ? passed >= 0 && count * 6000 <= passed : passed >= BLS_TRIES[count];
        if (!due) continue;
        // Mở app giữa chừng thì bỏ qua các lượt đã lỡ.
        tried.set(key, !UNITS[event.type] ? Math.floor(passed / 6000) + 1 : BLS_TRIES.filter((t) => t <= passed).length);
        await fetchResult(event);
      }
    } catch (err) {
      console.error(err);
    }
    if (!stopped) timer = setTimeout(tick, wait);
  }
  tick();
  return () => { stopped = true; clearTimeout(timer); };
}

const LIVE_FEEDS = [20910258, 100727362, 10000664, 19836768].map((id) => `https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=${id}`);

async function liveNews(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CNBC lỗi ${res.status}`);
  const xml = new DOMParser().parseFromString(await res.text(), 'text/xml');
  return [...xml.querySelectorAll('item')].map((item) => {
    const get = (name) => item.querySelector(name)?.textContent.trim() ?? '';
    return { time: Date.parse(get('pubDate')), source: 'CNBC', title: get('title'), summary: get('description').slice(0, 200), link: get('link'), topic: 'thế giới' };
  });
}

/** Tin trong [from, to] (ms), mới trước. Tin hôm nay lấy thêm thẳng từ CNBC. */
export async function loadNews(from, to) {
  const days = daysBetween(from, to, 14);
  const jobs = [...days.map(async (day) => (await readDoc(`news-${day}`)) ?? []), ...(Date.now() - to < DAY ? LIVE_FEEDS.map(liveNews) : [])];
  const pages = await Promise.allSettled(jobs);
  for (const p of pages) if (p.status === 'rejected') console.error(p.reason);
  if (pages.every((p) => p.status === 'rejected')) throw new Error('không tải được tin tức');
  const found = new Map(pages.flatMap((p) => p.value ?? []).filter((n) => n.time >= from && n.time <= to).map((n) => [n.title, n]));
  return [...found.values()].sort((a, b) => b.time - a.time);
}

/** Mọi tin trong lịch của các nước, theo tuần. */
export async function loadWeeks(from, to) {
  // Tên doc là ngày đầu tuần theo lịch nguồn (chủ nhật hoặc thứ hai), nên thử từng ngày.
  const pages = await Promise.all(daysBetween(from - 7 * DAY, to, 40).map((day) => readDoc(`week-${day}`)));
  return pages.flatMap((p) => p ?? []).filter((e) => Date.parse(e.time) >= from && Date.parse(e.time) <= to);
}

export const loadMacro = () => readDoc('macro');
export const loadRanking = (symbol) => readDoc(`ranking-${symbol}`);

function daysBetween(from, to, max) {
  const days = [];
  for (let day = Math.floor(from / DAY); day <= Math.floor(to / DAY) && days.length < max; day++) days.push(new Date(day * DAY).toISOString().slice(0, 10));
  return days;
}
