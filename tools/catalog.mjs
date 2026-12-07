import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'parse5';
const ROOT = 'old-site/samsung';
const urls = [...fs.readFileSync(ROOT + '/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decodeURIComponent(new URL(m[1]).pathname));
const attr = (n, k) => (n.attrs || []).find(a => a.name === k)?.value || '';
const text = (n) => n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join('');
const kids = n => (n.childNodes || []).filter(c => c.tagName);
const find = (n, f) => { if (f(n)) return n; for (const c of n.childNodes || []) { const r = find(c, f); if (r) return r; } };
const sig = c => {
  const h = find(c, x => /^h[2-4]$/.test(x.tagName || ''));
  return `${c.tagName}.${attr(c, 'class').split(' ').slice(0, 3).join('.')} «${(h ? text(h) : text(c)).replace(/\s+/g, ' ').trim().slice(0, 40)}»`;
};
const cat = {}; const kinds = {};
for (const u of urls) {
  const f = path.join(ROOT, u, 'index.html');
  const doc = parse(fs.readFileSync(f, 'utf8'));
  const main = find(doc, n => n.tagName === 'main');
  const types = [...fs.readFileSync(f, 'utf8').matchAll(/"@type":"([A-Za-z]+)"/g)].map(m => m[1]);
  const kind = types.includes('Article') ? 'article' : types.includes('ProfilePage') ? 'profile' : types.includes('Service') ? 'service' : 'other';
  (kinds[kind] ||= []).push(u);
  const col = find(main, n => attr(n, 'class') === 'min-w-0' || attr(n, 'class').startsWith('min-w-0'));
  const blocks = col ? kids(col) : kids(main);
  for (const b of blocks) { const s = kind + ' | ' + sig(b).replace(/«.*»/, m => /پرسش|خدمت مرتبط|نویسنده|جواب نداد|مشابه|زیرمجموعه|پوشش|منبع|نشانی/.test(m) ? m : '«…»'); (cat[s] ||= []).push(u); }
}
for (const [k, v] of Object.entries(kinds)) console.log(k, v.length, k === 'other' || k === 'profile' ? v.join(' ') : '');
console.log('---');
for (const [s, v] of Object.entries(cat).sort((a, b) => b[1].length - a[1].length)) console.log(String(v.length).padStart(4), s.slice(0, 150));
