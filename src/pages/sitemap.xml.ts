/** /sitemap.xml — همان آدرس و همان فهرست سایت قبلی (۲۵۷ آدرس).
 *  lastmod: برای محتوا همان فرانت‌متر (تاریخ واقعی تغییر)، برای صفحه‌های ویژه sitemap-special.json
 *  و برای لیست قیمت تاریخ به‌روزرسانی قیمت‌ها از CRM. صفحه‌ی noindex در سایت‌مپ نمی‌آید. */
import type { APIRoute } from 'astro';
import { all } from '../lib/content';
import { abs } from '../lib/site';
import special from '../data/sitemap-special.json';
import crm from '../data/crm-prices.json';
import centers from '../data/service-centers.json';

export const GET: APIRoute = async () => {
  const { articles, pages } = await all();
  // صفحه هایی که قیمت روز CRM را نشان می دهند با همان تاریخ قیمت تازه می شوند؛ لیست نمایندگی ها با تاریخ فهرست مراکز
  const LIVE: Record<string, string | null | undefined> = { '/': crm.updatedAt, '/samsung-repair-prices/': crm.updatedAt, '/samsung-mobile-repairs/': crm.updatedAt, '/contact-us/': centers.updatedAt };
  const pick = (path: string, own?: string | null) => (LIVE[path] && (!own || LIVE[path]! > own) ? LIVE[path] : own);
  const rows: { path: string; lastmod?: string | null }[] = special.map((s) => ({ path: s.path, lastmod: pick(s.path, s.lastmod) }));
  for (const e of [...pages, ...articles]) {
    if (/noindex/.test(e.data.robots)) continue;
    rows.push({ path: e.data.path, lastmod: pick(e.data.path, e.data.lastmod ?? e.data.modDate ?? e.data.pubDate) });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows
    .map((r) => `<url><loc>${abs(r.path)}</loc>${r.lastmod ? `<lastmod>${new Date(r.lastmod).toISOString()}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
