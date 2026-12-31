/* گارد برابری سئو (docs/14 §۱۴.۷ بند A): صفحه‌هایی که آگاهانه بازنویسی نمی‌شوند باید همان
 * عنوان، توضیح، robots، canonical و H1 سایت قبلی را داشته باشند، تیترهای H2 متن را از دست ندهند
 * و حجم متن‌شان افت نکند. مرجع: reference/seo-baseline.json (خزش ۱۴۰۵/۰۹/۱۶).
 * صفحه‌های بازنویسی‌شده در CHANGED آمده‌اند و فقط canonical و robots آن‌ها سنجیده می‌شود. */
import fs from 'node:fs';
import path from 'node:path';
const DIST = 'dist';
const CHANGED = new Set([
  // ۸ دی ۱۴۰۵: زمان تعویض باتری و ال سی دی به دستور مالک (H1 همان)
  '/samsung-lcd-replacement/', '/samsung-phone-battery-replacement/', '/samsung-repair-aladdin/',
  '/', '/contact-us/', '/samsung-mobile-repairs/', '/samsung-repair-prices/',
  // صف هفتگی UPDATE-QUEUE، بازنویسی آگاهانه ۲۲ آذر ۱۴۰۵ (H1 همان، عنوان با تایید مالک)
  '/samsung-microwave-problems/', '/why-are-samsung-phones-popular-in-iran/', '/samsung-galaxy-s25/', '/reasons-why-a-samsung-phone-suddenly-turns-off-and-wont-turn-on/', '/why-doesnt-the-samsung-phone-turn-on-after-the-update/', '/shadow-falling-on-samsung-phone-screen/', '/fix-error-screen-overlay-detectedon-samsung/', '/increase-the-speed-of-the-samsung-phone/', '/solving-the-flashing-problem-of-the-samsung-phone-screen/', '/bluetooth-problems-in-samsung-phones/',
  // ۵ دی ۱۴۰۵: بازنویسی برای نیت «نمایندگی در شمال تهران» (H1 همان)
  '/samsung-repair-north-tehran/',
  // ۱۰ دی ۱۴۰۵: متن یکتا برای غرب تهران (عنوان، توضیح و H1 همان)
  '/samsung-repair-in-west-of-tehran/',
  // ۲۸ آذر ۱۴۰۵: توضیح متا با تایید مالک
  '/samsung-charso-dealership/',
  // صف هفتگی UPDATE-QUEUE، بازنویسی آگاهانه ۲۹ آذر ۱۴۰۵ (H1 همان)
  '/are-samsung-foldable-phones-worth-buying/', '/clear-cache-of-samsung-phone/', '/hide-apps-on-samsung/', '/how-to-connect-samsung-phone-to-tv/', '/not-installing-the-program-on-the-samsung-phone/', '/review-and-how-to-use-artificial-intelligence-capabilities-of-galaxy-ai/', '/samsung-bixby-assistant/', '/samsung-smartwatch/', '/sim-card-not-recognized-in-samsung-phone/', '/what-is-the-best-samsung-gaming-phone/',
  // صف هفتگی UPDATE-QUEUE، بازنویسی آگاهانه ۶ دی ۱۴۰۵ (H1 همان، عنوان با تایید مالک)
  '/all-about-samsung-z-flip-7-specifications/', '/find-my-mobile-in-samsung-phone/', '/increase-the-ram-of-the-samsung-phone/', '/samsung-laptop-cooling/', '/samsung-phone-charging-color/', '/samsung-phone-microphone-repair/', '/samsung-s24fe/', '/samsung-secret-codes/', '/types-of-phoneglasses/', '/حل-مشکل-کارنکردن-سنسور-اثرانگشت-گوشی-س/']);
// نسخه‌ی old-site تازه‌تر از خزش مرجع است (docs/14 §۱۴.۱۰ فاز ۰): مرجع این صفحه خود old-site است
const NEWER_IN_SOURCE = new Set(['/problem-logging-into-samsung-account/']);
// تیترهای قالب قدیم که در قالب تازه با بلوک دیگری جایگزین شده‌اند
const TEMPLATE_H2 = /^(سوالات متداول|پرسش های متداول|مطالب مرتبط|خدمت مرتبط|اگر مشکل|نویسنده|درباره نویسنده|ایراد مشابه|خدمات زیرمجموعه|این خدمت بخشی از|دیگر شهرهای|فهرست مطالب|چه کسانی این مطلب|تعمیرکار و بازبین|.*برتر سرویس$)/;
const dec = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const strip = (s) => dec(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const words = (html) => (html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').match(/[\p{L}\p{N}_]+/gu) || []).length;
const base = JSON.parse(fs.readFileSync('reference/seo-baseline.json', 'utf8'));
const errs = [], warns = [];
for (const b of base) {
  const p = b.path;
  const f = path.join(DIST, p, 'index.html');
  if (!fs.existsSync(f)) { errs.push(`${p}: فایل نیست`); continue; }
  const h = fs.readFileSync(f, 'utf8');
  const get = (re) => { const m = h.match(re); return m ? dec(m[1]) : null; };
  const now = {
    title: get(/<title>([^<]*)<\/title>/), desc: get(/<meta name="description" content="([^"]*)"/), robots: get(/<meta name="robots" content="([^"]*)"/),
    canonical: get(/<link rel="canonical" href="([^"]*)"/), h1: [...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1])),
    h2: [...h.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1])), words: words(h),
  };
  if (decodeURI(now.canonical ?? '') !== decodeURI(b.canonical ?? '')) errs.push(`${p}: canonical ${now.canonical} ≠ ${b.canonical}`);
  if ((now.robots ?? 'index, follow') !== (b.robots ?? 'index, follow')) errs.push(`${p}: robots ${now.robots} ≠ ${b.robots}`);
  if (CHANGED.has(p) || NEWER_IN_SOURCE.has(p)) continue;
  if (now.title !== b.title) errs.push(`${p}: title\n   قبلی: ${b.title}\n   حالا: ${now.title}`);
  if ((now.desc ?? '') !== (b.desc ?? '')) errs.push(`${p}: description\n   قبلی: ${b.desc}\n   حالا: ${now.desc}`);
  const sp = (a) => JSON.stringify((a ?? []).map((x) => x.replace(/\s+/g, ' ').trim()));
  if (sp(now.h1) !== sp(b.h1)) errs.push(`${p}: h1 ${JSON.stringify(b.h1)} → ${JSON.stringify(now.h1)}`);
  const have = new Set(now.h2);
  const lost = (b.h2 ?? []).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x && !TEMPLATE_H2.test(x) && !have.has(x));
  if (lost.length) errs.push(`${p}: H2 گم شده: ${lost.join(' | ')}`);
  if (b.words && now.words < b.words * 0.8) warns.push(`${p}: متن ${now.words} کلمه (قبلی ${b.words})`);
}
if (warns.length) console.warn(`⚠ check:parity — ${warns.length} صفحه با افت حجم متن بیش از ۲۰٪:\n` + warns.slice(0, 40).join('\n'));
if (errs.length) { console.error(`✗ check:parity — ${errs.length} خطا\n` + errs.slice(0, 60).join('\n')); process.exit(1); }
console.log(`✓ check:parity — ${base.length - CHANGED.size} صفحه هم‌ارز سایت قبلی (${CHANGED.size} صفحه بازنویسی آگاهانه)`);
