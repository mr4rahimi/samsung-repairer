import fs from 'node:fs';
import { parse } from 'parse5';
const [,, file, depthArg] = process.argv;
const doc = parse(fs.readFileSync(file, 'utf8'));
const find = (n, tag) => { if (n.tagName === tag) return n; for (const c of n.childNodes || []) { const r = find(c, tag); if (r) return r; } };
const attr = (n, k) => (n.attrs || []).find(a => a.name === k)?.value || '';
const text = (n) => n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join('');
const max = Number(depthArg || 3);
function walk(n, d) {
  for (const c of n.childNodes || []) {
    if (!c.tagName || ['script','style','svg','path'].includes(c.tagName)) continue;
    const t = text(c).replace(/\s+/g, ' ').trim();
    const h = /^h[1-4]$/.test(c.tagName);
    if (d <= max || h) console.log('  '.repeat(d) + c.tagName + (attr(c,'id') ? '#' + attr(c,'id') : '') + ' .' + attr(c,'class').slice(0, 40) + (h || d === max ? '  «' + t.slice(0, 70) + '»' : ''));
    if (d < max || h === false && d < 8) walk(c, d + 1);
  }
}
walk(find(doc, 'main'), 0);
