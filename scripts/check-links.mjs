/* گارد پیوند و متن (docs/14 L7):
 * - هر پیوند داخلی باید به صفحه یا فایل موجود در dist برسد (پیوند به ریدایرکت یا ۴۰۴ = خطا)
 * - هیچ نیم‌فاصله‌ای (U+200C) در HTML خروجی نباشد (قاعده‌ی متن کاربر)
 * - پیوند «#شناسه» در همان صفحه باید مقصد داشته باشد */
import fs from 'node:fs';
import path from 'node:path';
const DIST = 'dist';
const SITE = 'https://samsung-repairer.ir';
const pages = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) pages.push(p); } };
walk(DIST);
const exists = (u) => {
  const p = decodeURI(u.split('#')[0].split('?')[0]);
  if (!p) return true;
  const f = path.join(DIST, p);
  return p.endsWith('/') ? fs.existsSync(path.join(f, 'index.html')) : fs.existsSync(f);
};
const errors = []; let links = 0;
// L7: پیوند های ورودی از متن اصلی (داخل <main>) و توزیع انکر سه صفحه هدف
const inbound = new Map(); const anchors = { '/': new Map(), '/samsung-mobile-repairs/': new Map(), '/contact-us/': new Map() };
const txt = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const page = '/' + path.relative(DIST, file).replace(/index\.html$/, '');
  const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
  if (body.includes('‌')) errors.push(`نیم‌فاصله در ${page}`);
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const main = (body.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  for (const m of main.matchAll(/<a\s[^>]*href="(\/[^"#?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
    const to = decodeURI(m[1]); const a = txt(m[2]) || ((m[2].match(/<img[^>]*\salt="([^"]+)"/) || [])[1] ?? '');
    if (to === page) continue;
    if (!a && !/aria-label=/.test(m[0])) errors.push(`انکر خالی به ${to} در ${page}`);
    if (/کلیک کنید|اینجا بزنید/.test(a)) errors.push(`انکر «کلیک کنید» به ${to} در ${page}`);
    if (!inbound.has(to)) inbound.set(to, new Set());
    inbound.get(to).add(page);
    if (anchors[to] && a) anchors[to].set(a, (anchors[to].get(a) ?? 0) + 1);
  }
  for (const m of body.matchAll(/<a\s[^>]*href="([^"]+)"/g)) {
    let h = m[1].replace(/&amp;/g, '&');
    if (h.startsWith(SITE)) h = h.slice(SITE.length) || '/';
    if (h.startsWith('#')) { if (h.length > 1 && !ids.has(decodeURIComponent(h.slice(1)))) errors.push(`لنگر بی‌مقصد ${h} در ${page}`); continue; }
    if (!h.startsWith('/') || h.startsWith('//')) continue;
    links++;
    if (!exists(h)) errors.push(`پیوند شکسته ${h} در ${page}`);
    else if (!h.split('#')[0].endsWith('/') && !/\.[a-z0-9]+$/i.test(h.split('#')[0])) errors.push(`پیوند بدون اسلش پایانی ${h} در ${page}`);
  }
}
const sitemap = fs.existsSync(path.join(DIST, 'sitemap.xml')) ? [...fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeURI(m[1].slice(SITE.length) || '/')) : [];
const weak = sitemap.filter((u) => (inbound.get(u)?.size ?? 0) < 3);
for (const [to, map] of Object.entries(anchors)) {
  const top = [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, n]) => `${a} (${n})`).join('، ');
  console.log(`  انکرهای ${to}: ${top}`);
}
if (weak.length) console.log(`  ⚠ ${weak.length} صفحه سایت مپ کمتر از ۳ لینک ورودی از متن دارند: ${weak.slice(0, 12).join(' ')}${weak.length > 12 ? ' …' : ''}`);
if (errors.length) { console.error(`✗ check:links — ${errors.length} خطا\n` + [...new Set(errors)].slice(0, 60).join('\n')); process.exit(1); }
console.log(`✓ check:links — ${pages.length} صفحه، ${links} پیوند داخلی سالم، بدون نیم‌فاصله`);
