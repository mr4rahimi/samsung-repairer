/** قواعد لینک داخلی L1 تا L5 (docs/14 §۱۴.۱۰ فاز ۱ بند «ج»).
 *  متن مقاله ها دست نمی خورد؛ فقط href لینک های موجود عوض می شود (L1) یا روی عبارتی که خودش در متن هست لینک گذاشته می شود (L2). */
import gsc from '../data/gsc-top.json';

const MOBILE = '/samsung-mobile-repairs/';
const strip = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** موضوع صفحه از عنوان و آدرس: گوشی، لوازم خانگی، دستگاه های دیگر. */
const APPLIANCE = /(یخچال|فریزر|لباسشویی|لباس شویی|ظرفشویی|ظرف شویی|ماکروفر|مایکروویو|تلویزیون|کولر|جارو|گاز|اجاق|لوازم خانگی|refrigerator|washing|dishwasher|microwave|tv|air-conditioner|vacuum|gas-stove|appliance)/i;
const OTHER = /(لپ ?تاپ|مانیتور|ساعت هوشمند|گلکسی واچ|تبلت|laptop|monitor|watch|tablet|printer|office)/i;
export type Topic = 'phone' | 'appliance' | 'other';
export const topicOf = (d: { path: string; h1?: string; title?: string }): Topic => {
  const s = `${d.path} ${d.h1 ?? ''} ${d.title ?? ''}`;
  if (APPLIANCE.test(s)) return 'appliance';
  if (OTHER.test(s)) return 'other';
  return 'phone';
};

/** رتبه کلیک سرچ کنسول (۲۸ روز) برای انتخاب مطالب مرتبط و راهنماهای پرخواننده. */
const clicks = new Map((gsc.pages as { path: string; clicks: number }[]).map((p) => [p.path, p.clicks]));
export const clicksOf = (path: string) => clicks.get(path) ?? 0;

// L1: صاحب کلمه انکرش را بگیرد
const TO_HOME = /^(نمایندگی (رسمی )?(تعمیرات|تعمیر) سامسونگ|مرکز (تخصصی )?تعمیرات سامسونگ|نمایندگی سامسونگ)( در تهران)?$/;
const TO_CONTACT = /^(لیست نمایندگی (های|ها)|آدرس و تلفن|شماره نمایندگی|شماره تماس نمایندگی)/;

// L2: عبارت هایی که لینک متنی به تعمیر گوشی می گیرند (به ترتیب اولویت)
const L2_PHRASES = ['تعمیر گوشی سامسونگ', 'تعمیرات موبایل سامسونگ', 'تعمیرات گوشی سامسونگ', 'تعمیر موبایل سامسونگ', 'تعمیرکار گوشی سامسونگ'];

export function applyLinkRules(html: string, path: string, topic: Topic): string {
  // L1
  let out = html.replace(/<a\s([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, href, post, inner) => {
    if (!href.startsWith('/')) return m;
    const t = strip(inner);
    let to: string | null = null;
    if (TO_HOME.test(t)) to = '/';
    else if (TO_CONTACT.test(t)) to = '/contact-us/';
    if (!to || to === href || to === path) return m;
    return `<a ${pre}href="${to}"${post}>${inner}</a>`;
  });

  // L2: فقط مقاله های گوشی، فقط اگر هنوز لینکی به تعمیر گوشی ندارد، فقط یک بار و فقط داخل <p>
  if (topic === 'phone' && path !== MOBILE && !out.includes(`href="${MOBILE}"`)) {
    let done = false;
    out = out.replace(/<p>([\s\S]*?)<\/p>/g, (m, inner) => {
      if (done) return m;
      // تکه های بیرون از لینک های موجود
      const parts = inner.split(/(<a\b[\s\S]*?<\/a>)/);
      for (let i = 0; i < parts.length && !done; i += 2) {
        for (const ph of L2_PHRASES) {
          const k = parts[i].indexOf(ph);
          if (k === -1) continue;
          parts[i] = parts[i].slice(0, k) + `<a href="${MOBILE}">${ph}</a>` + parts[i].slice(k + ph.length);
          done = true;
          break;
        }
      }
      return done ? `<p>${parts.join('')}</p>` : m;
    });
  }
  return out;
}

/** موضوع مقاله برای فیلتر وبلاگ (دسته های فرانت متر سایت قبلی درهم است؛ از آدرس و تیتر ساخته می شود). */
export type BlogTopic = 'repair' | 'guide' | 'review' | 'devices' | 'appliance';
export const BLOG_TOPICS: { id: BlogTopic; label: string }[] = [
  { id: 'repair', label: 'رفع مشکل و تعمیر گوشی' },
  { id: 'guide', label: 'ترفند و آموزش گلکسی' },
  { id: 'review', label: 'معرفی و راهنمای خرید' },
  { id: 'devices', label: 'تبلت، لپ تاپ و ساعت' },
  { id: 'appliance', label: 'لوازم خانگی' },
];
const B_APPLIANCE = /(یخچال|فریزر|لباسشویی|لباس شویی|ظرفشویی|ظرف شویی|ماکروفر|مایکروویو|تلویزیون|کولر|جارو|اجاق|لوازم خانگی|refrigerator|washing|dishwasher|microwave|-tv|air-conditioner|vacuum|appliance)/i;
const B_FIX = /(تعمیر|تعویض|خراب|مشکل|ارور|خطا|ایراد|علت|دلیل|رفع|خاموش|روشن نمی|شارژ نمی|هزینه|قیمت|repair|replace|error|fix|problem)/i;
const B_REVIEW = /(مشخصات|مقایسه|بررسی|معرفی|بهترین|خرید|کدام|specification|compare|review|vs|best)/i;
export const blogTopic = (d: { path: string; h1?: string }): BlogTopic => {
  const s = `${d.path} ${d.h1 ?? ''}`;
  if (B_APPLIANCE.test(s)) return 'appliance';
  if (OTHER.test(s)) return 'devices';
  if (B_FIX.test(s)) return 'repair';
  if (B_REVIEW.test(s)) return 'review';
  return 'guide';
};
export const topicLabel = (t: BlogTopic) => BLOG_TOPICS.find((x) => x.id === t)!.label;
