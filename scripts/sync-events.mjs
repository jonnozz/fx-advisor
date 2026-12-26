// Tự cập nhật lịch tin, dự báo, kết quả và tiêu đề tin tức vào Firestore (events/*). GitHub Actions chạy mỗi 30 phút.
// Nguồn nào lỗi thì bỏ qua nguồn đó và giữ dữ liệu cũ; mọi nguồn cùng lỗi thì báo lỗi.
import fs from 'node:fs';
import { api, projectId } from './google.mjs';
import { UNITS, blsActual, fedResult, fetchBls } from '../public/releases.js';

const root = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/events`;
const HOUR = 3600e3, DAY = 24 * HOUR;
const errors = [];

async function readDoc(name) {
  try {
    return JSON.parse((await api('GET', `${root}/${name}`)).fields.json.stringValue);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}
const writeDoc = (name, data) =>
  api('PATCH', `${root}/${name}`, { fields: { json: { stringValue: JSON.stringify(data) }, updatedAt: { integerValue: String(Date.now()) } } });

async function get(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; calendar-fetch)' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw Object.assign(new Error(`${new URL(url).host} lỗi ${res.status}`), { status: res.status });
  return res.text();
}

const attempt = async (name, run) => {
  try {
    return await run();
  } catch (err) {
    errors.push(name);
    console.error(`${name}: ${err.message}`);
    return [];
  }
};

/** Giờ New York (đã tính giờ mùa hè) sang ISO UTC. */
function fromNewYork(year, month, day, hour, minute) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const shown = new Date(guess).toLocaleString('sv-SE', { timeZone: 'America/New_York' });
  return iso(guess + guess - Date.parse(`${shown.replace(' ', 'T')}Z`));
}
const iso = (ms) => new Date(ms).toISOString().replace(/:\d\d\.\d{3}Z$/, 'Z');

// ---------- lịch ----------
async function blsSchedule() {
  const names = { 'Consumer Price Index': 'CPI', 'Employment Situation': 'NFP' };
  return (await get('https://www.bls.gov/schedule/news_release/bls.ics')).replaceAll('\r', '').split('BEGIN:VEVENT').flatMap((block) => {
    const type = names[block.match(/^SUMMARY:(.*)$/m)?.[1].trim()];
    const at = block.match(/^DTSTART[^:]*:(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/m);
    return type && at ? [{ type, time: fromNewYork(...at.slice(1).map(Number)) }] : [];
  });
}

async function fedSchedule() {
  const text = (await get('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '|').replace(/[|\s]*\|[|\s]*/g, '|');
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const parts = text.split(/(20\d\d) FOMC Meetings/);
  const found = [];
  for (let i = 1; i < parts.length; i += 2) {
    // Họp 2 ngày, công bố ngày thứ hai lúc 14:00 New York. "Jan/Feb" thì ngày thứ hai thuộc tháng sau.
    for (const [, name, day] of parts[i + 1].matchAll(/\|([A-Z][a-z]+(?:\/[A-Z][a-z]+)?)\|\d{1,2}-(\d{1,2})\*?(?=\|)/g)) {
      const month = months.indexOf(name.split('/').at(-1).slice(0, 3).toLowerCase()) + 1;
      if (month) found.push({ type: 'FOMC', time: fromNewYork(Number(parts[i]), month, Number(day), 14, 0) });
    }
  }
  if (!found.length) throw new Error('trang lịch Fed đổi cấu trúc');
  return found;
}

/** Tuần này: dự báo của CPI, việc làm, Fed; lịch BOJ, ECB; và các tin Mỹ quan trọng khác. */
async function weekForecast() {
  const known = { 'CPI y/y': 'CPI', 'Non-Farm Employment Change': 'NFP', 'Federal Funds Rate': 'FOMC', 'BOJ Policy Rate': 'BOJ', 'Main Refinancing Rate': 'ECB' };
  return JSON.parse(await get('https://nfs.faireconomy.media/ff_calendar_thisweek.json')).flatMap(({ title, country, date, impact, forecast, previous }) => {
    const type = { USD: ['CPI', 'NFP', 'FOMC'], JPY: ['BOJ'], EUR: ['ECB'] }[country]?.includes(known[title]) ? known[title] : null;
    if (!type && !(country === 'USD' && impact === 'High')) return [];
    const event = { type: type ?? 'USD', time: iso(Date.parse(date)), ...(!type && { name: title }) };
    if (UNITS[type]) return [{ ...event, ...(forecast && { forecast: parseFloat(forecast) }), ...(previous && { previous: parseFloat(previous) }), unit: UNITS[type] }];
    return [{ ...event, ...(forecast && { forecast }), ...(previous && { previous }) }];
  });
}

const dayOf = (e) => e.time.slice(0, 10);
const keyOf = (e) => `${e.type}|${dayOf(e)}|${e.name ?? ''}`;

export function mergeEvents(old, fresh, now) {
  const all = new Map(old.map((e) => [keyOf(e), e]));
  for (const e of fresh) {
    // Tin sắp tới bị dời ngày: bỏ ngày cũ cùng loại, cùng tháng.
    if (Date.parse(e.time) > now && e.type !== 'USD') {
      for (const [key, x] of all) if (x.type === e.type && Date.parse(x.time) > now && x.time.slice(0, 7) === e.time.slice(0, 7) && dayOf(x) !== dayOf(e)) all.delete(key);
    }
    const { approx, ...before } = all.get(keyOf(e)) ?? {};
    all.set(keyOf(e), { ...before, ...e });
  }
  return [...all.values()].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}

// ---------- kết quả ----------
const lacksResult = (e, now) => Date.parse(e.time) <= now && now - Date.parse(e.time) < 10 * DAY;

async function fillResults(events, now) {
  for (const type of ['CPI', 'NFP']) {
    const missing = events.filter((e) => e.type === type && e.actual === undefined && lacksResult(e, now));
    if (!missing.length) continue;
    const data = await fetchBls(type);
    for (const e of missing) {
      const actual = blsActual(type, data, e.time);
      if (actual !== undefined) Object.assign(e, { actual, unit: UNITS[type] });
    }
  }
  for (const e of events.filter((x) => x.type === 'FOMC' && !x.result && lacksResult(x, now))) await fillFed(e);
}

async function fillFed(event) {
  try {
    const result = fedResult(await get(`https://www.federalreserve.gov/newsevents/pressreleases/monetary${dayOf(event).replaceAll('-', '')}a.htm`));
    if (result) event.result = result;
  } catch (err) {
    if (err.status !== 404) throw err; // 404 là chưa công bố
  }
}

// ---------- tin tức ----------
const FEEDS = [
  ['CNBC', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258'],
  ['CNBC', 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362'],
  ['investingLive', 'https://investinglive.com/feed/'],
];
const decode = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function readFeed([source, url]) {
  const xml = await get(url);
  const field = (item, name) => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? '');
  return xml.split('<item>').slice(1).map((item) => ({ time: Date.parse(field(item, 'pubDate')), source, title: field(item, 'title'), summary: field(item, 'description').slice(0, 220), link: field(item, 'link') }))
    .filter((n) => n.title && n.time);
}

async function saveNews(items) {
  let added = 0;
  for (const [day, list] of Map.groupBy(items, (n) => new Date(n.time).toISOString().slice(0, 10))) {
    const old = (await readDoc(`news-${day}`)) ?? [], links = new Set(old.map((n) => n.link)), fresh = list.filter((n) => !links.has(n.link) && links.add(n.link));
    if (!fresh.length) continue;
    await writeDoc(`news-${day}`, [...old, ...fresh].sort((a, b) => a.time - b.time));
    added += fresh.length;
  }
  return added;
}

// ---------- chạy ----------
const now = Date.now();
const [schedules, news] = await Promise.all([
  Promise.all([attempt('Lịch BLS', blsSchedule), attempt('Lịch Fed', fedSchedule), attempt('Dự báo tuần', weekForecast)]),
  Promise.all(FEEDS.map((f) => attempt(`Tin ${f[0]}`, () => readFeed(f)))),
]);
const calendar = (await readDoc('calendar')) ?? JSON.parse(fs.readFileSync(new URL('../public/events.json', import.meta.url), 'utf8'));
const since = Date.parse(calendar.events[0].time);
calendar.events = mergeEvents(calendar.events, schedules.flat().filter((e) => Date.parse(e.time) >= since), now);
await attempt('Kết quả tin', () => fillResults(calendar.events, now));
calendar.updated = iso(now);
await writeDoc('calendar', calendar);
const upcoming = calendar.events.filter((e) => Date.parse(e.time) > now);
console.log(`Lịch: ${calendar.events.length} tin, ${upcoming.length} sắp tới. Tin tức mới: ${await saveNews(news.flat())}. Lỗi: ${errors.join(', ') || 'không'}`);
if (schedules.flat().length + news.flat().length === 0) process.exitCode = 1;

// Sắp tới giờ Fed: ở lại chờ rồi hỏi mỗi 2 giây, để kết quả vào app sau vài giây thay vì đợi lượt chạy sau.
const fed = calendar.events.find((e) => e.type === 'FOMC' && !e.result && Date.parse(e.time) - now < 75 * 60e3 && now - Date.parse(e.time) < 30 * 60e3);
if (fed) {
  const start = Date.parse(fed.time), stop = start + 30 * 60e3;
  console.log(`Chờ Fed công bố lúc ${fed.time}`);
  await new Promise((r) => setTimeout(r, Math.max(0, start - Date.now())));
  while (!fed.result && Date.now() < stop) {
    await fillFed(fed).catch((err) => console.error(err.message));
    if (!fed.result) await new Promise((r) => setTimeout(r, 2000));
  }
  if (fed.result) {
    calendar.updated = iso(Date.now());
    await writeDoc('calendar', calendar);
    console.log(`Fed: ${fed.result}`);
  }
}
