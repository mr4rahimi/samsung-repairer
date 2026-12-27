/** قیمت قطعات سامسونگ از CRM (scripts/fetch-crm.mjs → crm-prices.json) — گروه‌بندی برای جدول‌ها و اسکیما. */
import data from '../data/crm-prices.json';
import { toman, faDigits } from './fa';

export const GRADES = [
  { id: 'ORIGINAL', name: 'اورجینال' },
  { id: 'HIGH_COPY', name: 'های کپی' },
  { id: 'COPY', name: 'کپی' },
] as const;
type Row = { device: string; model: string; part: string; updatedAt: string; prices: Record<string, number> };

// یکدست کردن نام‌های ناهمگون کاتالوگ CRM
const PART_ALIAS: Record<string, string> = { lcd: 'ال سی دی', 'ال سی دی': 'ال سی دی' };
const PART_TITLE: Record<string, string> = { 'ال سی دی': 'ال سی دی و تاچ', 'گلس فنی': 'گلس (شیشه رو)' };
const PART_ORDER = ['ال سی دی', 'باتری', 'درب پشت', 'گلس فنی', 'سوکت شارژ', 'برد شارژ', 'دوربین سلفی', 'شیشه دوربین', 'فینگر', 'فریم دور'];
const DEVICE_ORDER = ['موبایل', 'تبلت'];
const DEVICE_NAME: Record<string, string> = { موبایل: 'گوشی', تبلت: 'تبلت' };

const norm = (p: string) => PART_ALIAS[p.toLowerCase()] ?? p;
const seen = new Map<string, Row>();
for (const r of (data.rows as Row[])) {
  const row = { ...r, part: norm(r.part) };
  const k = `${row.device}|${row.model}|${row.part}`;
  const old = seen.get(k);
  if (!old || old.updatedAt < row.updatedAt) seen.set(k, row);
}
export const rows = [...seen.values()];
export const updatedAt: string | null = data.updatedAt;
export const hasPrices = rows.length > 0;

export type Group = { device: string; deviceName: string; part: string; title: string; id: string; rows: Row[]; low: number; high: number };
const rank = (list: string[], v: string) => { const i = list.indexOf(v); return i === -1 ? 99 : i; };
const modelKey = (m: string) => m.replace(/^Galaxy\s*/i, '');
export const groups: Group[] = (() => {
  const map = new Map<string, Row[]>();
  for (const r of rows) { const k = `${r.device}|${r.part}`; map.set(k, [...(map.get(k) ?? []), r]); }
  return [...map.entries()].map(([k, list]) => {
    const [device, part] = k.split('|');
    const all = list.flatMap((r) => Object.values(r.prices));
    list.sort((a, b) => modelKey(a.model).localeCompare(modelKey(b.model), 'en', { numeric: true }));
    return { device, deviceName: DEVICE_NAME[device] ?? device, part, title: `قیمت ${PART_TITLE[part] ?? part} ${DEVICE_NAME[device] ?? device} سامسونگ`,
      id: `p-${rank(DEVICE_ORDER, device)}-${rank(PART_ORDER, part)}-${list.length}`, rows: list, low: Math.min(...all), high: Math.max(...all) };
  }).sort((a, b) => rank(DEVICE_ORDER, a.device) - rank(DEVICE_ORDER, b.device) || rank(PART_ORDER, a.part) - rank(PART_ORDER, b.part) || b.rows.length - a.rows.length);
})();

export const priceText = (n?: number) => (n ? toman(n) : 'استعلام');
export const searchKey = (r: Row) => `${r.model} ${r.model.replace(/^Galaxy\s*/i, '')} ${r.part} ${r.device} ${DEVICE_NAME[r.device] ?? ''}`.toLowerCase();
export const orderPrice = (r: Row) => GRADES.filter((g) => r.prices[g.id]).map((g) => `${g.name} ${toman(r.prices[g.id])}`).join('، ');
export const countText = () => faDigits(rows.length);

/** OfferCatalog برای اسکیما: هر گروه یک AggregateOffer (ریال = تومان × ۱۰). */
export const offerCatalog = (name: string, list: Group[] = groups) => ({
  '@type': 'OfferCatalog', name,
  itemListElement: list.map((g) => ({
    '@type': 'AggregateOffer', name: g.title.replace(/^قیمت /, 'تعویض '),
    lowPrice: g.low * 10, highPrice: g.high * 10, priceCurrency: 'IRR', offerCount: g.rows.length,
    itemOffered: { '@type': 'Service', name: g.title.replace(/^قیمت /, 'تعویض ') },
  })),
});

/** پیدا کردن ردیف قیمت با نام ناهمگون مدل در کاتالوگ CRM («Galaxy A53 5G»، «A53»، «S 25 Ultra»). */
const mkey = (m: string) => m.toLowerCase().replace(/galaxy|samsung|\(.*?\)|[45]g/g, '').replace(/\bu\b/, 'ultra').replace(/plus/, '+').replace(/[\s_-]+/g, '');
/** نسخه 4G و 5G این مدل ها دو گوشی جدا با قطعه جدا هستند؛ برای بقیه مدل ها تازه ترین قیمت ثبت شده ملاک است. */
const SPLIT_5G = new Set(['a22', 'a32', 'a52', 's20fe']);
const is5g = (m: string) => /5g/i.test(m);
export const findRow = (model: string, part: string, device = 'موبایل') => {
  const k = mkey(model);
  return rows.filter((r) => r.device === device && r.part === part && mkey(r.model) === k && (!SPLIT_5G.has(k) || is5g(r.model) === is5g(model))).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
};
/** بازه قیمت یک قطعه در یک کیفیت؛ ۵٪ دو سر کنار گذاشته می شود تا یک خطای ورود داده (مثلا باتری ۴۵ میلیونی) متن صفحه را خراب نکند. */
export const lowHigh = (part: string, device = 'موبایل', grade = 'ORIGINAL') => {
  const v = rows.filter((r) => r.device === device && r.part === part && r.prices[grade]).map((r) => r.prices[grade]).sort((a, b) => a - b);
  if (!v.length) return null;
  const cut = Math.floor(v.length * 0.05);
  const t = v.slice(cut, v.length - cut || undefined);
  return { low: t[0], high: t[t.length - 1], count: v.length };
};
