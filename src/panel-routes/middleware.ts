import { defineMiddleware } from 'astro:middleware';
import { COOKIE, verify, configured } from './lib/auth';
import { KEYSTATIC_CSS, PANEL_BAR, FORCE_DARK } from './lib/theme';

/* این میان‌افزار سه کار می‌کند:
 *
 *  ۱. احراز هویت — هر مسیری جز صفحه ورود نشست معتبر می‌خواهد، از جمله
 *     /api/keystatic. اگر فقط صفحه‌ها بسته بودند، یک درخواست ساده به آن
 *     API فایل‌ها را می‌خواند یا می‌نوشت.
 *  ۲. مهار مسیرها — اپ پنل همان کدبیس سایت است، پس ذاتاً کل سایت سامسونگ را
 *     هم سرو می‌کند. کسی که وارد پنل می‌شود نباید صفحه‌ی عمومی سایت را
 *     ببیند؛ هر مسیر ناشناخته به فهرست سایت‌ها برمی‌گردد.
 *  ۳. تم — Keystatic کلاس‌های هش‌شده دارد و از بیرون قابل استایل‌دهی نیست،
 *     پس CSS و نوار ناوبری را داخل HTML پاسخش تزریق می‌کنیم.
 *
 * فقط در اپ پنل نصب می‌شود (astro.config.panel.mjs)، نه در بیلد تولید.
 */

/** مسیرهایی که واقعاً بخشی از پنل این سایت‌اند. */
const PANEL_PREFIXES = ['/panel', '/keystatic', '/api/keystatic', '/api/publish'];

const isPanelPath = (p: string) => PANEL_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));

/* ورود، خروج و فهرست سایت‌ها روی panel.6fx.ir زندگی می‌کنند و بین همه‌ی
 * سایت‌ها مشترک‌اند. اینجا زیردامنه‌ی دیگری است، پس آدرس‌ها مطلق‌اند.
 *
 * کوکی نشست چون روی `.6fx.ir` ست می‌شود بین زیردامنه‌ها منتقل می‌گردد
 * (PANEL_COOKIE_DOMAIN در lib/auth.ts) — همان چیزی که «یک بار ورود» را
 * ممکن می‌کند. */
const HUB = process.env.PANEL_HUB_URL || 'https://panel.6fx.ir';
const LOGIN = `${HUB}/login`;
const SITES = `${HUB}/panel`;

/** دارایی‌های ساخته‌شده و فایل‌های عمومی (تصاویر پیش‌نمایش Keystatic). */
const isAsset = (p: string) =>
  p.startsWith('/_astro/') ||
  p.startsWith('/images/') ||
  p.startsWith('/fonts/') ||

  /\.[a-z0-9]{2,5}$/i.test(p);

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;

  if (isAsset(pathname) && !pathname.endsWith('.html')) return next();

  if (!configured()) {
    return new Response(
      'پنل پیکربندی نشده: PANEL_USER و PANEL_PASSWORD و PANEL_SECRET در .env لازم‌اند.',
      { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    );
  }

  if (!verify(ctx.cookies.get(COOKIE)?.value)) {
    // API باید کد بگیرد نه HTML، وگرنه fetch سردرگم می‌شود.
    if (pathname.startsWith('/api/')) return new Response('نشست معتبر نیست', { status: 401 });
    /* به صفحه‌ی ورودِ مشترک روی ریشه می‌رویم، نه یک نسخه‌ی دوم زیر /hp.
       چون هر دو اپ یک PANEL_SECRET دارند، کوکی‌ای که آنجا صادر می‌شود
       اینجا هم معتبر است — همان چیزی که «یک بار ورود» را ممکن می‌کند. */
    /* `next` باید آدرس کامل باشد: اپ ریشه روی زیردامنه‌ی دیگری است و یک
       مسیر نسبی آنجا معنای دیگری دارد. */
    const to = isPanelPath(pathname) ? new URL(pathname, ctx.url.origin).href : SITES;
    return ctx.redirect(`${LOGIN}?next=${encodeURIComponent(to)}`, 302);
  }

  // وارد شده ولی مسیر بخشی از پنل نیست → صفحه‌ی سایت عمومی است. نشانش نده.
  if (!isPanelPath(pathname)) return ctx.redirect(SITES, 302);

  const res = await next();

  // تم فقط روی صفحه‌های HTML کی‌استاتیک تزریق می‌شود.
  if (!pathname.startsWith('/keystatic')) return res;
  if (!res.headers.get('content-type')?.includes('text/html')) return res;

  /* صفحه‌ی Keystatic یک جزیره‌ی کلاینتی است و اصلاً <head> یا <body> ندارد؛
     مرورگر خودش می‌سازدشان. پس نمی‌شود روی </head> تکیه کرد — استایل را بعد
     از doctype می‌گذاریم (مرورگر خودش به head می‌بردش) و نوار را ته سند.
     کلاس طرح را هم React زمان اجرا می‌گذارد، پس با اسکریپت اجباری می‌کنیم. */
  const html = await res.text();
  /* صفحه‌ی Keystatic نه <meta charset> دارد نه charset در هدر، پس مرورگر
     latin-1 فرض می‌کرد و متن فارسی نوار به‌هم‌ریخته می‌شد. */
  const head =
    `<meta charset="utf-8">` +
    `<style id="panel-glass">${KEYSTATIC_CSS}</style><script>${FORCE_DARK}</script>`;
  const out = html.replace('<!DOCTYPE html>', `<!DOCTYPE html>${head}`) + PANEL_BAR;

  const headers = new Headers(res.headers);
  headers.delete('content-length'); // طول عوض شد
  headers.set('content-type', 'text/html; charset=utf-8');
  return new Response(out, { status: res.status, headers });
});
