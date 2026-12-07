import { config, collection, fields } from '@keystatic/core';
import team from './src/data/team.json';

/* پنل محتوای samsung-repairer.ir — آینه‌ی `src/content.config.ts` (docs/14).
 *
 * ⚠️ قیدهایی که هرکدام یک بار پنل ایسوس/اچ‌پی/اپل را از کار انداختند:
 *  - هر کلیدی که در فرانت‌متر هست باید اینجا تعریف شود؛ کلید ناشناخته = فایل باز نمی‌شود.
 *  - `extension: 'md'` لازم است؛ وگرنه Keystatic دنبال .mdx می‌گردد و فهرست خالی است.
 *  - بدنه‌ها HTML خام‌اند؛ `fields.markdoc` آن‌ها را دست‌نخورده برمی‌گرداند.
 *  - هیچ فیلد `fields.image` نیست: مقدار بیرون از پوشه‌اش را هنگام ذخیره بی‌صدا پاک می‌کند.
 *
 * آدرس صفحه از `path` می‌آید، نه از نام فایل. تغییر `path` یعنی تغییر آدرس؛
 * scripts/check-urls.mjs در آن صورت انتشار را متوقف می‌کند.
 * متن بدون نیم‌فاصله نوشته شود؛ scripts/check-links.mjs نیم‌فاصله را رد می‌کند.
 */

const people = (section: string) => team.people.filter((p) => p.section === section).map((p) => ({ label: `${p.name} (${p.jobTitle})`, value: p.id }));
const optText = (label: string, description?: string, multiline = false) => fields.text({ label, description, multiline, validation: { isRequired: false } });

const meta = {
  title: fields.slug({
    name: { label: 'عنوان صفحه (تگ title)', description: 'حدود ۳۰ تا ۶۰ نویسه؛ همان که در نتایج گوگل دیده می شود.', validation: { length: { min: 10, max: 90 } } },
    slug: { label: 'نام فایل', description: 'فقط برای صفحه تازه. روی صفحه موجود عوض نکنید.' },
  }),
  description: fields.text({ label: 'توضیحات متا', description: 'حدود ۱۲۰ تا ۱۶۰ نویسه.', multiline: true }),
  h1: fields.text({ label: 'تیتر اصلی (H1)', validation: { length: { min: 5 } } }),
  path: fields.text({
    label: 'آدرس صفحه',
    description: '⚠️ مثل /samsung-lcd-replacement/ با اسلش اول و آخر. روی صفحه منتشرشده هرگز عوض نکنید.',
    validation: { length: { min: 1 }, pattern: { regex: /^\/.*\/$|^\/$/, message: 'باید با / شروع و با / تمام شود' } },
  }),
  robots: fields.select({
    label: 'نمایش در گوگل',
    options: [
      { label: 'index, follow — نمایش در گوگل', value: 'index, follow' },
      { label: 'noindex, follow — پنهان', value: 'noindex, follow' },
      { label: 'noindex, nofollow — کاملا پنهان', value: 'noindex, nofollow' },
    ],
    defaultValue: 'index, follow',
  }),
  ogTitle: optText('عنوان اشتراک گذاری (اختیاری)'),
  ogDescription: optText('توضیح اشتراک گذاری (اختیاری)', undefined, true),
  ogImage: optText('تصویر اشتراک گذاری (اختیاری)', 'نشانی کامل یا مسیر /images/…'),
  pubDate: optText('تاریخ انتشار', 'قالب ISO، مثل 2026-12-07T10:00:00.000Z'),
  modDate: optText('تاریخ آخرین ویرایش', 'بعد از بازنویسی واقعی متن به روز کنید. قالب ISO.'),
  lastmod: optText('lastmod سایت مپ', 'معمولا همان تاریخ آخرین ویرایش.'),
  reviewer: fields.select({ label: 'بازبین فنی', options: [{ label: '— ندارد', value: '' }, ...people('team')], defaultValue: '' }),
  lastReviewed: optText('تاریخ آخرین بازبینی', 'مثل 2026-12-07'),
  breadcrumb: fields.array(fields.object({ name: fields.text({ label: 'نام' }), href: fields.text({ label: 'پیوند' }) }), { label: 'مسیر صفحه (breadcrumb)', itemLabel: (p) => p.fields.name.value }),
  faq: fields.array(fields.object({ q: fields.text({ label: 'پرسش' }), a: fields.text({ label: 'پاسخ (متن یا HTML ساده)', multiline: true }) }), { label: 'سوالات متداول (روی صفحه و در اسکیما)', itemLabel: (p) => p.fields.q.value }),
};

const body = fields.markdoc({
  label: 'متن',
  description: 'تیترها H2 و H3. H1 را داخل متن نگذارید؛ از فیلد بالا می آید.',
  extension: 'md',
  options: { image: { directory: 'public/images/uploads', publicPath: '/images/uploads/' } },
});

const image = fields.object({
  src: optText('مسیر تصویر شاخص', 'مثل /images/2026/02/488.webp'),
  alt: optText('متن جایگزین تصویر'),
  width: fields.integer({ label: 'عرض', validation: { isRequired: false } }),
  height: fields.integer({ label: 'ارتفاع', validation: { isRequired: false } }),
}, { label: 'تصویر شاخص' });

export default config({
  storage: { kind: 'local' },
  ui: {
    brand: { name: 'مدیریت محتوا — نمایندگی تعمیرات سامسونگ' },
    navigation: { محتوا: ['articles'], 'صفحات خدمات و مناطق': ['pages'] },
  },
  collections: {
    articles: collection({
      label: 'مقاله ها',
      path: 'src/content/articles/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'modDate'],
      schema: {
        ...meta,
        headline: optText('تیتر اسکیما (اختیاری)'),
        image,
        author: fields.select({ label: 'نویسنده', options: people('authors'), defaultValue: 'mahdi-rahimi' }),
        categories: fields.array(fields.text({ label: 'دسته' }), { label: 'دسته ها', itemLabel: (p) => p.value }),
        readingTime: fields.integer({ label: 'زمان مطالعه (دقیقه)', validation: { isRequired: false } }),
        excerpt: optText('خلاصه برای کارت مقاله', undefined, true),
        body,
      },
    }),
    pages: collection({
      label: 'صفحات خدمات و مناطق',
      path: 'src/content/pages/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title'],
      schema: {
        ...meta,
        pageType: fields.select({ label: 'نوع صفحه (اسکیما)', options: [{ label: 'WebPage', value: 'WebPage' }, { label: 'AboutPage', value: 'AboutPage' }, { label: 'ContactPage', value: 'ContactPage' }], defaultValue: 'WebPage' }),
        badges: fields.array(fields.text({ label: 'نشان' }), { label: 'نشان های بالای صفحه', itemLabel: (p) => p.value }),
        service: fields.object({
          name: optText('نام خدمت (اسکیما Service)'),
          serviceType: optText('نوع خدمت'),
          areaServed: optText('محدوده خدمت', 'مثل تهران'),
        }, { label: 'خدمت' }),
        body,
      },
    }),
  },
});
