// Đọc kết quả tin Mỹ từ nguồn gốc. Dùng chung cho app (lấy ngay khi tin ra) và scripts/sync-events.mjs.
const BLS = 'https://api.bls.gov/publicAPI/v1/timeseries/data/'; // không cần key, 25 lượt/ngày mỗi IP
const SERIES = { CPI: 'CUUR0000SA0', NFP: 'CES0000000001' };
export const UNITS = { CPI: '% so với cùng kỳ', NFP: 'nghìn việc làm' };

/** Tin công bố tháng này là số của tháng trước. Trả về undefined nếu số tháng đó chưa có. */
export function blsActual(type, data, eventTime) {
  const month = new Date(eventTime);
  month.setUTCDate(1);
  const value = (back) => {
    const d = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - back, 1));
    const row = data.find((r) => r.year === String(d.getUTCFullYear()) && r.period === `M${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
    return row && Number(row.value);
  };
  const now = value(1), before = value(type === 'CPI' ? 13 : 2);
  if (!now || !before) return undefined;
  return type === 'CPI' ? Math.round((now / before - 1) * 1000) / 10 : Math.round(now - before);
}

export async function fetchBls(type) {
  const res = await fetch(BLS + SERIES[type]);
  if (!res.ok) throw new Error(`BLS lỗi ${res.status}`);
  const { status, message, Results } = await res.json();
  if (status !== 'REQUEST_SUCCEEDED') throw new Error(`BLS: ${message}`);
  return Results.series[0].data;
}

/** "4 to 4-1/4 percent" trong thông báo của Fed thành "tăng 0,25 lên 4,00-4,25%". */
export function fedResult(html) {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/&#8209;|[\u2010\u2011]/g, '-').replace(/\s+/g, ' ');
  const number = (s) => { const [whole, part] = s.split('-'), f = (part ?? whole).match(/^(\d)\/(\d)$/); return f ? (part ? Number(whole) : 0) + f[1] / f[2] : Number(whole); };
  const amount = '(\\d+(?:-\\d\\/\\d)?|\\d\\/\\d)';
  const m = text.match(new RegExp(`\\b(raise|lower|maintain|keep|increase|decrease|reduce)\\b[^.]{0,40}target range for the federal funds rate(?: by ${amount} percentage points?)?,? (?:to|at) ${amount} to ${amount} percent`, 'i'));
  if (!m) return undefined;
  const vn = (x) => x.toFixed(2).replace('.', ','), range = `${vn(number(m[3]))}-${vn(number(m[4]))}%`, verb = m[1].toLowerCase();
  if (['maintain', 'keep'].includes(verb)) return `giữ ${range}`;
  return `${['raise', 'increase'].includes(verb) ? 'tăng' : 'giảm'}${m[2] ? ` ${vn(number(m[2]))}` : ''} ${['raise', 'increase'].includes(verb) ? 'lên' : 'xuống'} ${range}`;
}

const dayText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const percent = (s) => Number(s).toFixed(2).replace('.', ',');

/** Lãi suất tiền gửi, là lãi suất chính của ECB. */
export function ecbResult(html) {
  const text = dayText(html);
  const moved = text.match(/deposit facility[^.]{0,160}? will be (increased|decreased|raised|lowered|reduced) to (\d+\.\d+)%/i);
  if (moved) return `${/increased|raised/i.test(moved[1]) ? 'tăng lên' : 'giảm xuống'} ${percent(moved[2])}%`;
  const kept = text.match(/deposit facility[^.]{0,160}? will remain unchanged at (\d+\.\d+)%/i);
  return kept ? `giữ ${percent(kept[1])}%` : undefined;
}

/** before: mức lãi suất lần họp trước, vì thông báo BOJ chỉ ghi mức mới. */
export function bojResult(source, before) {
  const text = source.replace(/\s+/g, ' '), rate = text.match(/overnight call rate to remain at around (\d+(?:\.\d+)?) percent/i)?.[1];
  if (!rate) return undefined;
  if (before === undefined) return `${percent(rate)}%`;
  return Number(rate) === before ? `giữ ${percent(rate)}%` : `${Number(rate) > before ? 'tăng lên' : 'giảm xuống'} ${percent(rate)}%`;
}
