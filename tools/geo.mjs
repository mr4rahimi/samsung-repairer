import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
for (const u of process.argv.slice(2)) {
  await p.goto('http://localhost:4329' + encodeURI(u));
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth; const out = [];
    for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width > W + 1 || r.left < -1 || r.right > W + 1) { let s = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ').join('.') : ''); out.push(`${s} L${Math.round(r.left)} W${Math.round(r.width)}`); } }
    return [W, document.documentElement.scrollWidth, out.slice(0, 12)];
  });
  console.log(u, JSON.stringify(r));
}
await b.close();
