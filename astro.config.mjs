// @ts-check
import { defineConfig } from 'astro/config';

/**
 * samsung-repairer.ir — خروجی ایستا، روی nginx سرور خودمان (185.164.73.224).
 *
 * حفظ آدرس‌ها قید اصلی است (docs/14 §۱۴.۹): همه‌ی صفحات با اسلش پایانی و بدون
 * پسوند، دقیقاً مثل سایت Next قبلی. سایت‌مپ را خودمان در src/pages/sitemap.xml.ts
 * می‌سازیم تا آدرس /sitemap.xml و lastmod واقعی همان قبلی بماند.
 */
export default defineConfig({
  site: 'https://samsung-repairer.ir',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  output: 'static',
  compressHTML: true,
  image: { domains: [], remotePatterns: [] },
  vite: { build: { cssCodeSplit: false } },
});
