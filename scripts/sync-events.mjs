// Tự cập nhật lịch tin, dự báo, kết quả, số liệu vĩ mô và tin tức vào Firestore (events/*). GitHub Actions chạy mỗi 30 phút.
// Nguồn nào lỗi thì bỏ qua nguồn đó và giữ dữ liệu cũ; mọi nguồn cùng lỗi thì báo lỗi.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { api, projectId } from './google.mjs';
import { get, readItems, readMacro, readNews } from './macro.mjs';
import { UNITS, blsActual, bojResult, ecbResult, fedResult, fetchBls } from '../public/releases.js';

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

const loadWeek = async () => JSON.parse(await get('https://nfs.faireconomy.media/ff_calendar_thisweek.json'));

/** Dự báo của CPI, việc làm, Fed và lịch BOJ, ECB trong tuần. */
function weekForecast(week) {
  const known = { 'CPI y/y': 'CPI', 'Non-Farm Employment Change': 'NFP', 'Federal Funds Rate': 'FOMC', 'BOJ Policy Rate': 'BOJ', 'Main Refinancing Rate': 'ECB' };
  return week.flatMap(({ title, country, date, forecast, previous }) => {
    const type = { USD: ['CPI', 'NFP', 'FOMC'], JPY: ['BOJ'], EUR: ['ECB'] }[country]?.includes(known[title]) ? known[title] : null;
    if (!type) return [];
    const event = { type, time: iso(Date.parse(date)) };
    if (UNITS[type]) return [{ ...event, ...(forecast && { forecast: parseFloat(forecast) }), ...(previous && { previous: parseFloat(previous) }), unit: UNITS[type] }];
    return [{ ...event, ...(forecast && { forecast }), ...(previous && { previous }) }];
  });
}

const dayOf = (e) => e.time.slice(0, 10);
const keyOf = (e) => `${e.type}|${dayOf(e)}`;

export function mergeEvents(old, fresh, now) {
  const all = new Map(old.map((e) => [keyOf(e), e]));
  for (const e of fresh) {
    // Tin sắp tới bị dời ngày: bỏ ngày cũ cùng loại, cùng tháng.
    if (Date.parse(e.time) > now) {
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
  for (const e of events.filter((x) => DECISIONS[x.type] && !x.result && lacksResult(x, now))) await attempt(`Kết quả ${e.type}`, async () => (await fillDecision(e), []));
}

const DECISIONS = {
  FOMC: async (day) => fedResult(await get(`https://www.federalreserve.gov/newsevents/pressreleases/monetary${day.replaceAll('-', '')}a.htm`)),
  async ECB(day) {
    const item = (await readItems('https://www.ecb.europa.eu/rss/press.html')).find((n) => n.title === 'Monetary policy decisions' && new Date(n.time).toISOString().startsWith(day));
    return item && ecbResult(await get(item.link));
  },
  /** BOJ chỉ công bố bằng PDF, đọc bằng pdftotext (poppler). */
  async BOJ(day, events) {
    const res = await fetch(`https://www.boj.or.jp/en/mopo/mpmdeci/mpr_${day.slice(0, 4)}/k${day.slice(2).replaceAll('-', '')}a.pdf`, { signal: AbortSignal.timeout(30_000) });
    const last = events.findLast((e) => e.type === 'BOJ' && e.result && dayOf(e) < day)?.result.match(/(\d+),(\d+)%/), before = last && Number(`${last[1]}.${last[2]}`);
    if (!res.ok) throw Object.assign(new Error(`BOJ lỗi ${res.status}`), { status: res.status });
    return bojResult(execFileSync('pdftotext', ['-', '-'], { input: Buffer.from(await res.arrayBuffer()), encoding: 'utf8' }), before);
  },
};

async function fillDecision(event) {
  try {
    const result = await DECISIONS[event.type](dayOf(event), calendar.events);
    if (result) event.result = result;
  } catch (err) {
    if (err.status !== 404) throw err; // 404 là chưa công bố
  }
}

// ---------- tin tức ----------
const titleKey = (n) => n.title.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 80);
async function saveNews(items) {
  let added = 0;
  for (const [day, list] of Map.groupBy(items, (n) => new Date(n.time).toISOString().slice(0, 10))) {
    const old = (await readDoc(`news-${day}`)) ?? [], seen = new Set(old.map(titleKey)), fresh = list.filter((n) => !seen.has(titleKey(n)) && seen.add(titleKey(n)));
    if (!fresh.length) continue;
    let all = [...old, ...fresh].sort((a, b) => a.time - b.time);
    while (Buffer.byteLength(JSON.stringify(all)) > 900_000) all = all.slice(50); // Firestore cho tối đa 1 MiB mỗi document
    await writeDoc(`news-${day}`, all);
    added += fresh.length;
  }
  return added;
}

// ---------- chạy ----------
const now = Date.now();
const [blsDates, fedDates, week, news, macro] = await Promise.all([attempt('Lịch BLS', blsSchedule), attempt('Lịch Fed', fedSchedule), attempt('Lịch tuần', loadWeek), readNews(attempt), readMacro(attempt)]);
const schedules = [blsDates, fedDates, weekForecast(week)];

const calendar = (await readDoc('calendar')) ?? JSON.parse(fs.readFileSync(new URL('../public/events.json', import.meta.url), 'utf8'));
calendar.events = calendar.events.filter((e) => e.type !== 'USD'); // các tin khác nằm ở week-*
const since = Date.parse(calendar.events[0].time);
calendar.events = mergeEvents(calendar.events, schedules.flat().filter((e) => Date.parse(e.time) >= since), now);
await attempt('Kết quả tin', () => fillResults(calendar.events, now));
calendar.updated = iso(now);
await writeDoc('calendar', calendar);
if (week.length) {
  // Mọi tin của mọi nước trong tuần, tên doc là ngày đầu tuần.
  const all = week.map(({ title, country, date, impact, forecast, previous }) => ({ time: iso(Date.parse(date)), country, title, impact, ...(forecast && { forecast }), ...(previous && { previous }) }));
  await writeDoc(`week-${all.reduce((min, e) => (e.time < min ? e.time : min), all[0].time).slice(0, 10)}`, all);
}
if (macro.series.length) await writeDoc('macro', { updated: iso(now), ...macro });
const upcoming = calendar.events.filter((e) => Date.parse(e.time) > now);
console.log(`Lịch: ${calendar.events.length} tin, ${upcoming.length} sắp tới. Tuần này: ${week.length} tin. Vĩ mô: ${macro.series.length} số liệu. Tin tức mới: ${await saveNews(news)}/${news.length}. Lỗi: ${errors.join(', ') || 'không'}`);
if (schedules.flat().length + news.length === 0) process.exitCode = 1;

// Sắp tới giờ Fed hoặc ECB: ở lại chờ rồi hỏi mỗi 2 giây, để kết quả vào app sau vài giây thay vì đợi lượt chạy sau.
const next = calendar.events.find((e) => ['FOMC', 'ECB'].includes(e.type) && !e.result && Date.parse(e.time) - now < 75 * 60e3 && now - Date.parse(e.time) < 30 * 60e3);
if (next) {
  const start = Date.parse(next.time), stop = start + 30 * 60e3;
  console.log(`Chờ ${next.type} công bố lúc ${next.time}`);
  await new Promise((r) => setTimeout(r, Math.max(0, start - Date.now())));
  while (!next.result && Date.now() < stop) {
    await fillDecision(next).catch((err) => console.error(err.message));
    if (!next.result) await new Promise((r) => setTimeout(r, next.type === 'FOMC' ? 2000 : 5000));
  }
  if (next.result) {
    calendar.updated = iso(Date.now());
    await writeDoc('calendar', calendar);
    console.log(`${next.type}: ${next.result}`);
  }
}
