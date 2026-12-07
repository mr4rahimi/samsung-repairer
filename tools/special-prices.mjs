// متن ثابت صفحه‌ی قیمت سایت قبلی → src/data/prices-page.json (بخش‌ها به HTML تمیز، بدون iframe و جدول گوشی)
import fs from 'node:fs';
import { parse, parseFragment, serialize } from 'parse5';
const attr = (n, k) => (n?.attrs || []).find((a) => a.name === k)?.value ?? '';
const KEEP = new Set(['href', 'colspan', 'rowspan', 'scope', 'id']);
const FLAT = new Set(['div', 'section', 'span', 'header', 'article', 'main', 'figure']);
const DROP = new Set(['svg', 'script', 'style', 'iframe', 'nav', 'button']);
function flat(n) {
  const kids = [];
  for (const c of n.childNodes || []) {
    if (c.nodeName === '#comment' || DROP.has(c.tagName)) continue;
    if (c.tagName && FLAT.has(c.tagName) && !(c.tagName === 'span' && n.tagName && !FLAT.has(n.tagName))) { flat(c); for (const g of c.childNodes) { g.parentNode = n; kids.push(g); } continue; }
    if (c.tagName) { c.attrs = c.attrs.filter((a) => KEEP.has(a.name)); flat(c); }
    if (c.nodeName === '#text' && !c.value.trim() && !n.tagName?.match(/^(p|li|td|th|summary|a|strong|b)$/)) continue;
    kids.push(c);
  }
  n.childNodes = kids;
}
const frag = parseFragment(fs.readFileSync('reference/special/samsung-repair-prices.html', 'utf8'));
flat(frag);
let html = serialize(frag);
// بخش‌ها بر اساس h2
const parts = html.split(/(?=<h2)/);
const out = { intro: parts[0], sections: parts.slice(1).map((p) => ({ title: (p.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1]?.replace(/<[^>]+>/g, '').trim(), html: p.replace(/<h2[^>]*>[\s\S]*?<\/h2>/, '').trim() })) };
fs.writeFileSync('src/data/prices-page.json', JSON.stringify(out, null, 1));
for (const s of out.sections) console.log('##', s.title, s.html.length, s.html.slice(0, 300).replace(/\n/g, ' '));
console.log('INTRO', out.intro.slice(0, 1200));
