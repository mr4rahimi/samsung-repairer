/** داده ی سبک همه ی مقاله ها برای فیلتر موضوع و جستجوی صفحه ی /blog/ (فقط با اولین فیلتر بارگذاری می شود). */
import { all } from '../../lib/content';
import { blogTopic, clicksOf } from '../../lib/linkrules';
import { jalali } from '../../lib/fa';

export async function GET() {
  const { articles } = await all();
  const posts = articles.map((a) => {
    const d: any = a.data;
    const ex = d.excerpt ? (d.excerpt.length > 170 ? d.excerpt.slice(0, 170).replace(/\s\S*$/, '') + '…' : d.excerpt) : '';
    return { p: d.path, t: d.h1, e: ex, i: d.image?.src ?? '', d: d.modDate ? jalali(d.modDate) : '', dt: d.modDate?.slice(0, 10) ?? '', r: d.readingTime ?? 0, k: blogTopic(d), c: clicksOf(d.path) };
  });
  return new Response(JSON.stringify(posts), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
