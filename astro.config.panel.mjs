/* کانفیگ پنل مدیریت samsung-repairer.ir — فقط برای Keystatic روی سرور.
 *
 * عمداً از `astro.config.mjs` جداست. آن فایل خروجی استاتیک سایت را می‌سازد
 * (که nginx همین سرور سرو می‌کند)؛ این فایل اپ SSR پنل را می‌سازد.
 *
 * الگو: hp-astro/astro.config.panel.mjs (همان درس‌ها):
 *  - هر پنل روی origin خودش: panel-samsung.6fx.ir. Keystatic مسیرهایش را مطلق
 *    ثبت می‌کند و `base` را نادیده می‌گیرد، پس زیرمسیر جواب نمی‌دهد.
 *  - ورود، خروج و فهرست سایت‌ها روی panel.6fx.ir هستند و اینجا تزریق نمی‌شوند؛
 *    کوکی روی `.6fx.ir` است و PANEL_SECRET با بقیه‌ی پنل‌ها یکی.
 *
 * اجرا:  npm run panel:build && npm run panel:start
 */

import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import { fileURLToPath } from 'node:url';
import keystatic from '@keystatic/astro';

function panelRoutes() {
  return {
    name: 'panel-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute, addMiddleware }) => {
        addMiddleware({
          entrypoint: fileURLToPath(new URL('./src/panel-routes/middleware.ts', import.meta.url)),
          order: 'pre',
        });
        injectRoute({ pattern: '/panel/publish', entrypoint: './src/panel-routes/panel/publish.astro', prerender: false });
        injectRoute({ pattern: '/api/publish', entrypoint: './src/panel-routes/api/publish.ts', prerender: false });
      },
    },
  };
}

export default defineConfig({
  site: 'https://panel-samsung.6fx.ir',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react(), keystatic(), panelRoutes()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PANEL_PORT ?? 3045),
  },
  /* پشت nginx بررسی مبدأ همیشه رد می‌شود؛ /api/publish به‌جایش هدر سفارشی
     می‌خواهد که فرم بین‌دامنه‌ای نمی‌تواند بفرستد. */
  security: { checkOrigin: false },
  outDir: './dist-panel',
});
