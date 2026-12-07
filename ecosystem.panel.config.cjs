/* پیکربندی PM2 برای پنل سامسونگ.
 *
 *   pm2 start ecosystem.panel.config.cjs && pm2 save
 *
 * ⚠️ پسوند باید دقیقاً `.config.cjs` باشد. PM2 فایل پیکربندی را از روی پسوند
 * تشخیص می‌دهد (.json، .yaml، .config.js، .config.cjs، .config.mjs). با نام
 * `ecosystem.panel.cjs` آن را یک **اسکریپت معمولی** می‌بیند و اجرا می‌کند:
 * اپی به نام `ecosystem.panel` ثبت می‌شود که هیچ کاری نمی‌کند و پنل اصلاً
 * بالا نمی‌آید. پروسه‌ی سرگردان `ecosystem.panel` روی سرور دقیقاً همین است.
 *
 * ⚠️ اسرار عمداً اینجا و در env نیستند.
 *
 * وقتی اپ با `pm2 start ... --update-env` و متغیرهای محیطی اجرا شود، PM2 آن
 * متغیرها را در /root/.pm2/dump.pm2 می‌نویسد تا بعد از ری‌بوت بازسازی کند.
 * آن فایل با دسترسی 644 ساخته می‌شود، یعنی PANEL_PASSWORD و PANEL_SECRET
 * برای هر کاربری روی سرور خواندنی می‌شوند — در حالی که خود .env دسترسی 600
 * دارد. کل زحمت 600 با یک کپی بی‌صدا خنثی می‌شد.
 *
 * راه‌حل: node خودش .env را می‌خواند (--env-file، از Node 20 به بعد). اسرار
 * فقط در یک فایل 600 می‌مانند و dump.pm2 چیزی جز مسیر و پورت ندارد.
 */
module.exports = {
  apps: [{
    name: 'samsung-panel',
    cwd: '/var/www/samsung-astro',
    script: 'dist-panel/server/entry.mjs',
    /* ⚠️ Node مستقل، فقط برای همین اپ.
       Astro 7 (از طریق undici 8) Node ≥ 22.19 می‌خواهد و Node سراسری سرور
       (/usr/local/bin/node) نسخه‌ی 22.15 است و همه‌ی اپ‌های دیگر به آن تکیه
       دارند؛ پس ارتقایش ممنوع است. 22.23.2 (همان نسخه‌ی لپ‌تاپ که بیلدش با
       سایت زنده بایت‌به‌بایت یکی بود) در /opt نصب شد — با چک‌سام رسمی nodejs.org. */
    interpreter: '/opt/node-v22.23.2-linux-x64/bin/node',
    interpreter_args: '--env-file=/var/www/samsung-astro/.env',
    env: {
      HOST: '127.0.0.1',
      PORT: '3045',
      NODE_ENV: 'production',
      /* گام‌های انتشار (src/panel-routes/api/publish.ts) `npm` و `node` را از
         PATH اجرا می‌کنند؛ بدون این، بیلد با Node سراسری 22.15 اجرا می‌شد. */
      PATH: '/opt/node-v22.23.2-linux-x64/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
    },
    max_memory_restart: '600M',
    autorestart: true,
  }],
};
