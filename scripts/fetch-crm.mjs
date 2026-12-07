/* داده‌ی زنده‌ی CRM در زمان بیلد → src/data/crm-prices.json
 *
 * چرا نه iframe: iframe ‏9fx.ir noindex و بین‌دامنه‌ای است و گوگل متنش را به صفحه نسبت نمی‌دهد.
 * جدول باید HTML واقعی خود صفحه باشد (docs/14 §۱۴.۵ بند ۱۱).
 *
 * بیلد هرگز به خاطر در دسترس نبودن CRM نمی‌شکند: اگر دریافت نشد، آخرین فایل می‌ماند. */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://9fx.ir/api/v1/public/price-list';
const BRAND = 'سامسونگ';
const OUT = path.resolve('src/data/crm-prices.json');
const GRADES = ['ORIGINAL', 'HIGH_COPY', 'COPY'];
const tidy = (s) => String(s ?? '').replace(/‌/g, ' ').replace(/\s+/g, ' ').trim(); // بی‌نیم‌فاصله (قاعده‌ی متن سایت)

async function page(n) {
  const res = await fetch(`${API}?search=${encodeURIComponent(BRAND)}&page=${n}`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const json = await res.json();
  if (!json?.success) throw new Error('success=false');
  return json.data;
}

try {
  const first = await page(1);
  const items = [...first.items];
  const pages = Math.ceil((first.total ?? 0) / (first.pageSize || 30));
  for (let n = 2; n <= pages; n++) items.push(...(await page(n)).items);
  const rows = items
    .filter((i) => i.brandName === BRAND)
    .map((i) => ({
      device: tidy(i.deviceTypeName), model: tidy(i.modelName), part: tidy(i.partName), updatedAt: i.updatedAt,
      prices: Object.fromEntries(GRADES.map((g) => [g, i.prices?.[g]?.sellPrice]).filter(([, v]) => typeof v === 'number' && v > 0)),
    }))
    .filter((r) => Object.keys(r.prices).length > 0);
  if (rows.length < 20) throw new Error(`فقط ${rows.length} ردیف — مشکوک، فایل قبلی نگه داشته شد`);
  const updatedAt = rows.map((r) => r.updatedAt).sort().at(-1);
  fs.writeFileSync(OUT, JSON.stringify({ fetchedAt: new Date().toISOString(), updatedAt, rows }, null, 1));
  console.log(`✓ fetch-crm: ${rows.length} ردیف قیمت سامسونگ (آخرین تغییر ${updatedAt})`);
} catch (err) {
  console.warn(`⚠ fetch-crm: دریافت قیمت ناموفق (${err.message}); ${fs.existsSync(OUT) ? 'نسخه‌ی قبلی ماند' : 'فایل خالی ساخته شد'}.`);
  if (!fs.existsSync(OUT)) fs.writeFileSync(OUT, JSON.stringify({ fetchedAt: null, updatedAt: null, rows: [] }, null, 1));
}
