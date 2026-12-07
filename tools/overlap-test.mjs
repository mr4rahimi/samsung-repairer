// متنی که زیر آیکن یا روی آیکن دیگری افتاده (هم پوشانی مستطیل متن با آیکن svg)، موبایل و دسکتاپ
import { chromium } from 'playwright';
const pages = ['/', '/samsung-mobile-repairs/', '/contact-us/', '/samsung-repair-prices/', '/blog/', '/blog/page/2/', '/samsung-tablet-repairs/', '/all-about-samsung-z-flip-7-specifications/', '/team/ilia-farzaneh/', '/samsung-repair-portfolio/'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let bad = 0;
for (const [name, vp] of [['mobile', { width: 390, height: 844 }], ['tablet', { width: 900, height: 1000 }], ['desktop', { width: 1366, height: 900 }]]) {
  const p = await (await b.newContext({ viewport: vp, isMobile: name === 'mobile' })).newPage();
  await p.route(/^https:\/\/(9fx\.ir|umami\.6fx\.ir)/, (r) => r.abort());
  for (const path of pages) {
    await p.goto('http://localhost:4329' + path, { waitUntil: 'load' });
    const hits = await p.evaluate(() => {
      const vis = (el) => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && el.getClientRects().length; };
      // آیکن های نوار ثابت (هدر و نوار پایین) روی محتوای اسکرول شده می آیند؛ فقط درون همان نوار سنجیده می شوند
      const fixedBar = (el) => el.closest('.site-header, .tabbar');
      // بخش دیده شدنی متن: بریده شده با هر والدی که overflow دارد (line-clamp و ellipsis)
      const clip = (el, r) => { let x = { ...r.toJSON() }; for (let a = el; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflow !== 'visible' || cs.overflowX !== 'visible') { const b = a.getBoundingClientRect(); x = { left: Math.max(x.left, b.left), right: Math.min(x.right, b.right), top: Math.max(x.top, b.top), bottom: Math.min(x.bottom, b.bottom) }; } } return x; };
      const icons = [...document.querySelectorAll('main svg, header svg, .tabbar svg')].filter((i) => vis(i) && !i.closest('[hidden],dialog:not([open]),.dd-panel,.mag-slide-img,.mcard-img')).map((i) => ({ r: i.getBoundingClientRect(), el: i }));
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        if (!n.textContent.trim() || !n.parentElement || !vis(n.parentElement) || n.parentElement.closest('svg,script,style,[hidden],dialog:not([open]),.sr-only,.dd-panel')) continue;
        // پاسخ پرسش های بسته (details) دیده نمی شود ولی کروم برایش مستطیل می دهد
        const dt = n.parentElement.closest('details:not([open])'); if (dt && !n.parentElement.closest('summary')) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const tr0 of rg.getClientRects()) {
          const tr = clip(n.parentElement, tr0);
          if (tr.right - tr.left < 1 || tr.bottom - tr.top < 1) continue;
          for (const { r, el } of icons) {
            if (fixedBar(el) !== fixedBar(n.parentElement)) continue;
            const w = Math.min(tr.right, r.right) - Math.max(tr.left, r.left), h = Math.min(tr.bottom, r.bottom) - Math.max(tr.top, r.top);
            if (w > 3 && h > 3) out.push(`«${n.textContent.trim().slice(0, 30)}» روی آیکن در ${el.parentElement.className || el.parentElement.tagName} ← ${(el.parentElement.parentElement?.className || el.parentElement.parentElement?.tagName)} / متن در ${n.parentElement.className || n.parentElement.tagName}`);
          }
        }
      }
      return [...new Set(out)];
    });
    for (const h of hits) { bad++; console.log(`✗ ${name} ${path}: ${h}`); }
  }
}
await b.close();
console.log(bad ? `${bad} هم پوشانی` : '✓ هیچ متنی روی آیکن نیست');
process.exit(bad ? 1 : 0);
