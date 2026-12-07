// نوار پایین موبایل: آیکن بالای برچسب و وسط هر خانه (بدون اسکرین شات)
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true })).newPage();
let bad = 0;
for (const path of ['/', '/blog/', '/samsung-mobile-repairs/']) {
  await p.goto('http://localhost:4329' + path);
  const r = await p.evaluate(() => [...document.querySelectorAll('.tabbar li > *')].map((el) => {
    const i = el.querySelector('svg').getBoundingClientRect(), e = el.getBoundingClientRect();
    return { t: el.textContent.trim(), col: getComputedStyle(el).flexDirection, dx: Math.round(i.x + i.width / 2 - (e.x + e.width / 2)) };
  }));
  for (const x of r) { const ok = x.col === 'column' && Math.abs(x.dx) <= 2; if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${path} ${x.t} ${x.col} dx=${x.dx}`); }
}
await b.close();
process.exit(bad ? 1 : 0);
