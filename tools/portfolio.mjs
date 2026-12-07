// استخراج داده‌ی صفحه‌ی نمونه کارها از reference/special → src/data/portfolio.json
import fs from 'node:fs';
import { parse } from 'parse5';
const html = fs.readFileSync('reference/special/samsung-repair-portfolio.html', 'utf8');
const doc = parse(html);
const attr = (n, k) => (n?.attrs || []).find((a) => a.name === k)?.value ?? '';
const text = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join('')).replace(/\s+/g, ' ').trim();
const findAll = (n, f, acc = []) => { if (f(n)) acc.push(n); for (const c of n.childNodes || []) findAll(c, f, acc); return acc; };
const lds = [...html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => [].concat(JSON.parse(m[1])));
const videos = lds.filter((x) => x['@type'] === 'VideoObject');
const faqLd = lds.find((x) => x['@type'] === 'FAQPage');
const sections = [];
for (const sec of findAll(doc, (n) => n.tagName === 'section')) {
  const h2 = findAll(sec, (n) => n.tagName === 'h2')[0];
  if (!h2) continue;
  const figs = findAll(sec, (n) => n.tagName === 'figure' || (n.tagName === 'img' && !findAll(sec, (f) => f.tagName === 'figure').length));
  const items = findAll(sec, (n) => n.tagName === 'img').map((img) => {
    const fig = findAll(sec, (n) => n.tagName === 'figure' && findAll(n, (x) => x === img).length)[0];
    const h3 = fig && findAll(fig, (n) => n.tagName === 'h3')[0];
    const p = fig && findAll(fig, (n) => n.tagName === 'figcaption')[0] && findAll(findAll(fig, (n) => n.tagName === 'figcaption')[0], (n) => n.tagName === 'p')[0];
    const src = attr(img, 'src');
    const v = videos.find((x) => x.thumbnailUrl.endsWith(src));
    return { src, alt: attr(img, 'alt'), width: +attr(img, 'width'), height: +attr(img, 'height'), title: h3 ? text(h3) : null, caption: p ? text(p) : null, ...(v ? { video: v.embedUrl, uploadDate: v.uploadDate } : {}) };
  });
  const paras = findAll(sec, (n) => n.tagName === 'p' && !findAll(sec, (f) => f.tagName === 'figcaption' && findAll(f, (x) => x === n).length).length).map(text);
  const subs = findAll(sec, (n) => n.tagName === 'h3' && !findAll(sec, (f) => f.tagName === 'figure' && findAll(f, (x) => x === n).length).length).map((h) => {
    const sib = h.parentNode.childNodes.filter((c) => c.tagName); const i = sib.indexOf(h);
    const ps = []; for (let j = i + 1; j < sib.length && sib[j].tagName === 'p'; j++) ps.push(text(sib[j]));
    return { title: text(h), paras: ps };
  });
  sections.push({ title: text(h2), intro: subs.length ? paras.slice(0, 1) : paras, items, subs });
}
const intro = text(findAll(doc, (n) => n.tagName === 'p')[0]);
const faq = faqLd.mainEntity.map((q) => ({ q: q.name, a: q.acceptedAnswer.text }));
fs.writeFileSync('src/data/portfolio.json', JSON.stringify({ intro, sections: sections.filter((s) => !/سوالات متداول|نمونه کار بعدی/.test(s.title)), faq }, null, 1));
console.log(sections.map((s) => `${s.title}: ${s.items.length} img, ${s.subs.length} subs, ${s.intro.length} p`).join('\n'));
