import { getCollection, type CollectionEntry } from 'astro:content';
import blogOrder from '../data/blog-order.json';

export type Entry = CollectionEntry<'articles'> | CollectionEntry<'pages'>;

let cache: { articles: CollectionEntry<'articles'>[]; pages: CollectionEntry<'pages'>[]; byPath: Map<string, Entry> } | null = null;
export async function all() {
  if (cache) return cache;
  const articles = await getCollection('articles');
  const pages = await getCollection('pages');
  const byPath = new Map<string, Entry>();
  for (const e of [...articles, ...pages]) byPath.set(e.data.path, e);
  // ترتیب وبلاگ همان ترتیب صفحه‌ی /blog/ سایت قبلی (blog-order.json)؛ بقیه بر اساس تاریخ
  const rank = new Map((blogOrder as string[]).map((s, i) => [s, i]));
  const r = (e: Entry) => rank.get(e.data.path.replace(/^\/|\/$/g, '')) ?? 1e6;
  articles.sort((a, b) => r(a) - r(b) || (b.data.pubDate ?? '').localeCompare(a.data.pubDate ?? ''));
  cache = { articles, pages, byPath };
  return cache;
}

/** متن ساده از HTML: موجودیت ها باز می شود (Astro دوباره escape می کند، پس &nbsp; خام نمایش داده نمی شد). */
const ENT: Record<string, string> = { nbsp: ' ', zwnj: ' ', quot: '"', apos: "'", lt: '<', gt: '>', laquo: '«', raquo: '»', hellip: '…', ndash: '،', mdash: '،' };
export const decodeEntities = (s: string) => s
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/&amp;/g, '&');

/** شناسه برای h2/h3 بدون id (برای فهرست مطالب) و بیرون کشیدن فهرست. */
export function withToc(html: string) {
  const toc: { id: string; text: string; level: number }[] = [];
  let n = 0;
  const out = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, inner) => {
    const text = decodeEntities(inner.replace(/<[^>]+>/g, '')).replace(/[\s\u200c]+/g, ' ').trim();
    if (!text) return m;
    let id = (attrs.match(/\sid="([^"]+)"/) || [])[1];
    if (!id) { id = `s-${++n}`; attrs += ` id="${id}"`; }
    toc.push({ id, text, level: tag === 'h2' ? 2 : 3 });
    return `<${tag}${attrs}>${inner}</${tag}>`;
  });
  return { html: wrapTables(out), toc };
}

/** بلوک‌های HTML قالبی سایت قبلی (extras) → تیتر و متن ساده، تا با طراحی جدید رندر شوند. */
export function blockParts(html = '') {
  const pick = (re: RegExp) => decodeEntities((html.match(re) || [])[1]?.replace(/<[^>]+>/g, '') || '').trim();
  return {
    eyebrow: pick(/^<span>([\s\S]*?)<\/span>/),
    title: pick(/<h2[^>]*>([\s\S]*?)<\/h2>/),
    text: (html.match(/<p>((?:(?!<\/p>)[\s\S])*)<\/p>/) || [])[1] || '',
  };
}

/** جدول بیرون از table-wrap روی موبایل کل صفحه را پهن می‌کند؛ در قاب اسکرول‌دار قرار می‌گیرد.
 *  (جدول تودرتو در محتوا نداریم؛ هر <table> با نزدیک‌ترین </table> بعدی جفت می‌شود.) */
export function wrapTables(html: string) {
  let out = '', pos = 0;
  for (;;) {
    const a = html.indexOf('<table', pos);
    if (a === -1) break;
    const b = html.indexOf('</table>', a);
    if (b === -1) break;
    const wrapped = /class="table-wrap"[^>]*>\s*$/.test(html.slice(Math.max(0, a - 80), a));
    out += html.slice(pos, a) + (wrapped ? '' : '<div class="table-wrap">') + html.slice(a, b + 8) + (wrapped ? '' : '</div>');
    pos = b + 8;
  }
  return out + html.slice(pos);
}
