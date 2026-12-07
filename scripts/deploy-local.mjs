/* انتشار روی همین سرور (docs/14 §۱۴.۹): سایت مستقیم از nginx سرور 185.164.73.224 سرو می‌شود.
 *
 *   node scripts/deploy-local.mjs
 *
 * جابه‌جایی اتمی: dist در releases/<زمان> کپی می‌شود و پیوند نمادین `current` (ریشه‌ی nginx)
 * یک‌جا به آن عوض می‌شود؛ هیچ لحظه‌ای سایت نیمه‌کاره سرو نمی‌شود. سه نسخه‌ی آخر برای
 * بازگشت سریع می‌ماند (ln -sfn releases/<قبلی> current).
 * بعد از جابه‌جایی چند آدرس کلیدی از خود nginx (127.0.0.1 با Host) بررسی می‌شود.
 *
 * پیش‌نیاز فقط روی سرور است؛ روی لپ‌تاپ اجرا نشود (SAMSUNG_WEBROOT تعریف نشده = توقف). */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.SAMSUNG_WEBROOT; // مثلا /var/www/samsung-repairer.ir
if (!ROOT) { console.error('✗ SAMSUNG_WEBROOT تعریف نشده؛ این اسکریپت فقط روی سرور اجرا می‌شود.'); process.exit(1); }
if (!fs.existsSync('dist/index.html') || !fs.existsSync('dist/sitemap.xml')) { console.error('✗ dist کامل نیست؛ اول npm run build'); process.exit(1); }

const releases = path.join(ROOT, 'releases');
fs.mkdirSync(releases, { recursive: true });
const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
const target = path.join(releases, stamp);
execFileSync('cp', ['-a', 'dist', target]);
const tmp = path.join(ROOT, 'current.tmp');
fs.rmSync(tmp, { force: true });
fs.symlinkSync(target, tmp);
fs.renameSync(tmp, path.join(ROOT, 'current')); // rename روی پیوند = جابه‌جایی اتمی
console.log(`✓ نسخه‌ی ${stamp} فعال شد`);

const old = fs.readdirSync(releases).sort().slice(0, -3);
for (const r of old) fs.rmSync(path.join(releases, r), { recursive: true, force: true });
if (old.length) console.log(`  ${old.length} نسخه‌ی قدیمی پاک شد`);

// بررسی سلامت از خود nginx، بی‌وابستگی به DNS
const checks = [['/', 'نمایندگی تعمیرات سامسونگ'], ['/samsung-mobile-repairs/', 'تعمیر گوشی سامسونگ'], ['/sitemap.xml', '<urlset'], ['/samsung-repair-prices/', 'price-table']];
let bad = 0;
for (const [p, needle] of checks) {
  try {
    const out = execFileSync('curl', ['-sk', '--max-time', '10', '-H', 'Host: samsung-repairer.ir', '-w', '\n%{http_code}', `https://127.0.0.1${encodeURI(p)}`], { encoding: 'utf8' });
    const code = out.slice(out.lastIndexOf('\n') + 1);
    const ok = code === '200' && out.includes(needle);
    console.log(`${ok ? '✓' : '✗'} ${p} → ${code}`);
    if (!ok) bad++;
  } catch (e) { console.log(`✗ ${p} → ${e.message}`); bad++; }
}
const prev = fs.readdirSync(releases).sort().at(-2);
if (bad) { console.error(`✗ ${bad} بررسی ناموفق؛ برای بازگشت: ln -sfn ${prev ? path.join(releases, prev) : '<نسخه‌ی قبلی>'} ${path.join(ROOT, 'current')}`); process.exit(1); }
