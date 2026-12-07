// آزمون رفتاری وبلاگ، مقاله و منوی کشویی دسکتاپ (بدون اسکرین شات)
import { chromium } from 'playwright';
const base = 'http://localhost:4329';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const out = [], fail = [];
const ok = (c, m) => (c ? out : fail).push(m);
for (const [name, vp] of [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp, isMobile: name === 'mobile', hasTouch: name === 'mobile' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.route(/^https:\/\/(9fx\.ir|umami\.6fx\.ir)/, (r) => r.abort());
  for (const p of ['/blog/', '/blog/page/2/', '/blog/page/19/', '/all-about-samsung-z-flip-7-specifications/', '/samsung-secret-codes/']) {
    await page.goto(base + p, { waitUntil: 'load' });
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(ov <= 0, `${name} ${p}: overflow ${ov}px`);
  }
  // فهرست
  await page.goto(base + '/blog/');
  ok(await page.locator('[data-mag-paged] .mcard').count() === 10, `${name}: 10 cards page 1`);
  await page.click('[data-topic="appliance"]');
  await page.waitForSelector('[data-mag-list] .mcard');
  const n = await page.locator('[data-mag-list] .mcard').count();
  ok(n > 0 && await page.locator('[data-mag-paged]').isHidden(), `${name}: topic filter shows ${n} cards, pager hidden`);
  ok((await page.locator('[data-mag-count]').textContent()).includes('لوازم خانگی'), `${name}: count text ${await page.locator('[data-mag-count]').textContent()}`);
  ok(page.url().includes('topic=appliance'), `${name}: url ${page.url()}`);
  await page.fill('[data-mag-q]', 'یخچال');
  await page.waitForTimeout(500);
  ok((await page.locator('[data-mag-count]').textContent()).includes('یخچال'), `${name}: search → ${await page.locator('[data-mag-count]').textContent()}`);
  await page.click('[data-mag-reset]');
  ok(await page.locator('[data-mag-paged]').isVisible(), `${name}: reset restores paged list`);
  await page.selectOption('[data-mag-sort]', 'popular');
  await page.waitForTimeout(200);
  ok(await page.locator('[data-mag-list] .mcard').count() === 12 && await page.locator('[data-mag-more]').isVisible(), `${name}: sort popular 12 + more`);
  await page.click('[data-mag-more]');
  ok(await page.locator('[data-mag-list] .mcard').count() === 24, `${name}: load more → 24`);
  await page.click('[data-view="list"]');
  ok(await page.locator('.mag-grid.is-list').count() > 0, `${name}: list view`);
  await page.click('[data-view="grid"]');
  // ورود با پیوند موضوع مقاله
  await page.goto(base + '/blog/#topic-devices');
  await page.waitForSelector('[data-mag-list] .mcard');
  ok(await page.locator('[data-topic="devices"]').getAttribute('aria-pressed') === 'true', `${name}: hash topic applied`);
  // اسلایدر
  await page.goto(base + '/blog/');
  await page.click('.mag-arrow.next');
  await page.waitForTimeout(900);
  ok((await page.locator('[data-mag-num]').textContent()) === '۰۲', `${name}: slider next → ${await page.locator('[data-mag-num]').textContent()}`);
  // کارت کامل کلیک پذیر
  await page.goto(base + '/blog/page/2/');
  const href = await page.locator('[data-mag-paged] .mcard-title a').first().getAttribute('href');
  const box = await page.locator('[data-mag-paged] .mcard-box').first().boundingBox();
  await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/blog/')), page.mouse.click(box.x + box.width * 0.5, box.y + box.height - 20)]);
  ok(decodeURI(new URL(page.url()).pathname) === decodeURI(href), `${name}: card click → ${decodeURI(page.url())}`);
  // صفحه بندی
  await page.goto(base + '/blog/page/10/');
  await page.click('.mp-step.next');
  ok(page.url().endsWith('/blog/page/11/'), `${name}: pager next → ${page.url()}`);
  const hs = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName).join(','));
  ok(!/H1,H3/.test(hs), `${name}: heading order page 11 ${hs.slice(0, 30)}`);
  // مقاله
  await page.goto(base + '/all-about-samsung-z-flip-7-specifications/');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
  await page.waitForTimeout(300);
  const pr = await page.evaluate(() => getComputedStyle(document.querySelector('.read-progress span')).transform);
  ok(pr !== 'none' && pr !== 'matrix(0, 0, 0, 1, 0, 0)', `${name}: progress ${pr}`);
  ok(await page.locator('.art-toc a.on').count() > 0, `${name}: toc active`);
  ok(await page.locator('.to-top.show').count() === 1, `${name}: to-top shown`);
  await page.click('.to-top');
  await page.waitForTimeout(2500);
  ok(await page.evaluate(() => scrollY) < 50, `${name}: to-top works`);
  if (name === 'mobile') {
    ok(await page.locator('.art-mtoc').isVisible() && await page.locator('.art-tocbox').isHidden(), `${name}: mobile toc only`);
  } else {
    ok(await page.locator('.art-mtoc').isHidden() && await page.locator('.art-tocbox').isVisible(), `${name}: sidebar toc only`);
    ok(await page.locator('.art-tocbox').getAttribute('open') === null && await page.locator('.art-tocbox .art-toc').isHidden(), 'desktop: toc closed by default');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2)); await page.waitForTimeout(300);
    const st = await page.locator('.art-tocbox').boundingBox();
    ok(st.y >= 0 && st.y < 200, `desktop: toc sticky at y=${Math.round(st.y)}`);
    ok((await page.locator('[data-toc-now]').textContent()).length > 3, `desktop: now reading ${await page.locator('[data-toc-now]').textContent()}`);
    await page.click('.art-tocbox summary');
    ok(await page.locator('.art-tocbox .art-toc').isVisible(), 'desktop: toc opens on click');
    const inner = await page.evaluate(() => { const o = document.querySelector('.art-tocbox .art-toc'); return o.scrollHeight - o.clientHeight; });
    ok(inner <= 0, `desktop: no inner scroll (${inner})`);
    await page.locator('.art-tocbox .art-toc a').nth(2).click(); await page.waitForTimeout(800);
    ok(await page.locator('.art-tocbox').getAttribute('open') === null, 'desktop: toc closes after pick');
    // منوی کشویی: هاور، پایین آمدن آرام موس تا گزینه و کلیک
    await page.goto(base + '/');
    const btn = page.locator('.nav .dd > button').first();
    await btn.hover();
    const item = page.locator('.nav .dd').first().locator('.dd-panel a').first();
    const b1 = await btn.boundingBox(), b2 = await item.boundingBox();
    await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2);
    await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 25 });
    ok(await item.isVisible(), 'desktop: dropdown stays open while moving down');
    const target = await item.getAttribute('href');
    await item.click();
    await page.waitForLoadState('load');
    ok(page.url().endsWith(target), `desktop: dropdown item click → ${page.url()}`);
  }
  ok(!errs.length, `${name}: page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close();
console.log(out.join('\n'));
if (fail.length) { console.log('\nFAIL:\n' + fail.join('\n')); process.exit(1); }
