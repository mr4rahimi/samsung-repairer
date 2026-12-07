/* گارد آدرس‌ها (docs/14 قید ۱): هیچ آدرسی از سایت قبلی نباید گم شود.
 * - هر آدرس reference/old-urls.txt (همه‌ی صفحه‌های خروجی سایت قبلی) باید در dist باشد.
 * - هر آدرس سایت‌مپ قبلی باید در sitemap.xml تازه باشد و برعکس (جز تفاوت‌های پذیرفته‌شده).
 * - هر آدرس sitemap.xml باید فایل داشته باشد، canonical همان آدرس و noindex نباشد.
 * شکست = خروج با کد ۱ (بیلد/انتشار متوقف). */
import fs from 'node:fs';
import path from 'node:path';
const DIST = 'dist';
const SITE = 'https://samsung-repairer.ir';
const read = (f) => fs.readFileSync(f, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
const fileFor = (p) => (p === '/404/' ? path.join(DIST, '404.html') : path.join(DIST, decodeURI(encodeURI(p)), 'index.html'));
const errors = [];

for (const p of read('reference/old-urls.txt')) if (!fs.existsSync(fileFor(p))) errors.push(`گم شده: ${p}`);

const sm = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const now = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeURI(m[1]).replace(SITE, ''));
const old = read('reference/old-sitemap-urls.txt');
const nowSet = new Set(now), oldSet = new Set(old);
for (const p of old) if (!nowSet.has(p)) errors.push(`از سایت‌مپ افتاده: ${p}`);
for (const p of now) if (!oldSet.has(p)) errors.push(`سایت‌مپ آدرس تازه دارد (اگر عمدی است به old-sitemap-urls اضافه کنید): ${p}`);
if (now.length !== nowSet.size) errors.push('آدرس تکراری در سایت‌مپ');

for (const p of now) {
  const f = fileFor(p);
  if (!fs.existsSync(f)) { errors.push(`سایت‌مپ به فایل ناموجود: ${p}`); continue; }
  const html = fs.readFileSync(f, 'utf8');
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!canon || decodeURI(canon) !== SITE + p) errors.push(`canonical نادرست در ${p}: ${canon}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) errors.push(`noindex در سایت‌مپ: ${p}`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) errors.push(`تعداد h1 نادرست در ${p}`);
}

if (errors.length) { console.error(`✗ check:urls — ${errors.length} خطا\n` + errors.slice(0, 80).join('\n')); process.exit(1); }
console.log(`✓ check:urls — ${read('reference/old-urls.txt').length} آدرس قبلی سالم، ${now.length} آدرس سایت‌مپ با canonical و یک h1`);
