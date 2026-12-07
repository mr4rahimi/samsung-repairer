import { chromium } from 'playwright';
const base = 'http://localhost:4329';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const out = [];
for (const [name, vp] of [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp, isMobile: name === 'mobile', hasTouch: name === 'mobile' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  // block external network (chat/umami/crm) — only record requests
  const ext = [];
  await page.route(/^https:\/\/(9fx\.ir|umami\.6fx\.ir)/, (r) => { ext.push(r.request().method() + ' ' + r.request().url().slice(0, 80)); r.abort(); });
  for (const p of ['/', '/samsung-mobile-repairs/', '/android-15/', '/samsung-repair-prices/', '/blog/page/3/', '/team/ilia-farzaneh/', '/contact-us/', '/samsung-repair-portfolio/', '/site-map/']) {
    await page.goto(base + encodeURI(p), { waitUntil: 'load' });
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ov > 0) out.push(`${name} ${p}: horizontal overflow ${ov}px`);
  }
  await page.goto(base + '/samsung-mobile-repairs/');
  if (name === 'mobile') {
    const tab = await page.locator('.tabbar').isVisible();
    out.push(`${name}: tabbar visible=${tab}`);
    await page.click('[data-drawer-open]');
    out.push(`${name}: drawer open=${await page.locator('#drawer').getAttribute('data-open') !== null}`);
    await page.keyboard.press('Escape');
    await page.click('.tabbar [data-order-open]');
  } else {
    out.push(`${name}: tabbar visible=${await page.locator('.tabbar').isVisible()}`);
    await page.locator('.page-hero [data-order-open]').first().click();
  }
  out.push(`${name}: sheet open=${await page.locator('#order-sheet').evaluate((d) => d.open)}`);
  await page.locator('#order-sheet button[type=submit]').click();
  out.push(`${name}: errors shown=${JSON.stringify(await page.locator('#order-sheet .err').allTextContents())}`);
  await page.fill('#sheet-order-fn', 'تست'); await page.fill('#sheet-order-ln', 'آزمایشی'); await page.fill('#sheet-order-ph', '۰۹۱۲۳۴۵۶۷۸۹');
  const [req] = await Promise.all([page.waitForRequest(/repair-request/), page.locator('#order-sheet button[type=submit]').click()]);
  out.push(`${name}: POST body=${req.postData()}`);
  await page.waitForTimeout(300);
  out.push(`${name}: msg=${await page.locator('#order-sheet .form-msg').textContent()}`);
  await page.keyboard.press('Escape');
  // price page order with picked price
  await page.goto(base + '/samsung-repair-prices/');
  await page.fill('.price-search input', 'A54');
  const vis = await page.locator('[data-price-row]:visible').count();
  out.push(`${name}: price search A54 rows=${vis}`);
  await page.locator('[data-price-row]:visible button').first().click();
  out.push(`${name}: picked=${await page.locator('#order-sheet [data-picked]').textContent()}`);
  await page.keyboard.press('Escape');
  // chat
  await page.locator(name === 'mobile' ? '.tabbar [data-chat-open]' : '.help-card [data-chat-open]').first().click();
  await page.waitForTimeout(300);
  out.push(`${name}: chat script=${await page.locator('script[src*="chat.js"]').count()} open=${await page.locator('script[src*="chat.js"]').getAttribute('data-open')}`);
  // video facade
  await page.goto(base + '/samsung-repair-portfolio/');
  await page.locator('[data-video]').first().click();
  out.push(`${name}: video iframe=${await page.locator('iframe.video-frame').count()}`);
  out.push(`${name}: external=${[...new Set(ext)].join(' | ')}`);
  out.push(`${name}: js errors=${JSON.stringify(errs.filter((e) => !/ERR_FAILED|net::/.test(e)))}`);
  await ctx.close();
}
await browser.close();
console.log(out.join('\n'));
