/** قواعد لینک داخلی L1 تا L5 (docs/14 §۱۴.۱۰ فاز ۱ بند «ج»).
 *  متن مقاله ها دست نمی خورد؛ فقط href لینک های موجود عوض می شود (L1) یا روی عبارتی که خودش در متن هست لینک گذاشته می شود (L2). */
import gsc from '../data/gsc-top.json';

const MOBILE = '/samsung-mobile-repairs/';
const strip = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();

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
const TO_HOME = /^(نمایندگی (رسمی )?(تعمیرات|تعمیر) سامسونگ|مرکز (تخصصی )?(تعمیرات|خدمات) سامسونگ|نمایندگی سامسونگ|تعمیرات سامسونگ|تعمیر سامسونگ)( در تهران)?$/;
// خوشه نمایندگی با نام دستگاه گوشی مال صفحه تعمیر گوشی است (تصمیم مالک ۱۷ آذر ۱۴۰۵)
const TO_MOBILE = /^(نمایندگی|مرکز) (تعمیرات|تعمیر) (گوشی|موبایل) سامسونگ( در تهران)?$/;
// سرچ کنسول: گوگل برای «سوکت شارژ» فقط این صفحه را نشان می دهد
const SOCKET = '/samsung-charging-port-repair-guide/';
const TO_SOCKET = /^تعمیر سوکت شارژ( گوشی)? سامسونگ$/;
const TO_CONTACT = /^(لیست نمایندگی (های|ها)|لیست مراکز|فهرست مراکز|آدرس و تلفن|شماره نمایندگی|شماره تماس نمایندگی)/;

// L2: عبارت هایی که لینک متنی به تعمیر گوشی می گیرند (به ترتیب اولویت)
const L2_PHRASES = ['تعمیر گوشی سامسونگ', 'تعمیرات موبایل سامسونگ', 'تعمیرات گوشی سامسونگ', 'تعمیر موبایل سامسونگ', 'تعمیرکار گوشی سامسونگ'];

const ROTATE: Record<string, string[]> = {
  [MOBILE]: ['تعمیرات موبایل سامسونگ', 'تعمیر گوشی سامسونگ', 'تعمیرات گوشی سامسونگ', 'تعمیر موبایل سامسونگ'],
  '/repair-samsung-phone-board/': ['تعمیر برد گوشی سامسونگ', 'تعمیر برد موبایل سامسونگ', 'تعمیرات برد گوشی سامسونگ'],
};

/** مقصد درست یک لینک داخلی بر اساس انکر (L1)؛ null یعنی دست نخورد. */
function l1Target(t: string, href: string, path: string): string | null {
  if (!href.startsWith('/')) return null;
  let to: string | null = null;
  if (TO_HOME.test(t)) to = '/';
  else if (TO_MOBILE.test(t)) to = MOBILE;
  else if (TO_SOCKET.test(t)) to = SOCKET;
  else if (TO_CONTACT.test(t)) to = '/contact-us/';
  return !to || to === href || to === path ? null : to;
}
const seedOf = (path: string) => [...path].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rotated = (href: string, t: string, path: string) => {
  const v = ROTATE[href];
  return v && t === v[0] ? v[seedOf(path) % v.length] : t;
};

/** همان قاعده L1 و چرخش انکر برای بلوک های extras (خدمت مرتبط، شهرها، یادداشت و…).
 *  لینک تکراری در کارت ها برداشته نمی شود، چون جزو ساختار صفحه اند. */
export function applyExtrasRules<T>(x: T, path: string): T {
  const walk = (v: any): any => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== 'object') return v;
    const o: any = {};
    for (const [k, val] of Object.entries(v)) o[k] = walk(val);
    if (typeof o.href === 'string' && typeof o.text === 'string') {
      const to = l1Target(o.text.trim(), o.href, path);
      if (to) o.href = to;
      o.text = rotated(o.href, o.text.trim(), path);
    }
    if (typeof o.html === 'string') {
      o.html = o.html.replace(/<a\s([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m: string, pre: string, href: string, post: string, inner: string) => {
        const t = strip(inner);
        const h = l1Target(t, href, path) ?? href;
        const r = rotated(h, t, path);
        return h === href && r === t ? m : `<a ${pre}href="${h}"${post}>${r === t ? inner : r}</a>`;
      });
    }
    return o;
  };
  return walk(x);
}

export function applyLinkRules(html: string, path: string, topic: Topic): string {
  // L1
  let out = html.replace(/<a\s([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, href, post, inner) => {
    const to = l1Target(strip(inner), href, path);
    return to ? `<a ${pre}href="${to}"${post}>${inner}</a>` : m;
  });

  // L6: به تعمیر گوشی و تعمیر برد در هر صفحه فقط یک لینک؛ بقیه متن ساده می شود.
  // انکر ثابت پرتکرار با عبارت هم معنی چرخانده می شود (بر اساس آدرس صفحه، ثابت در هر بیلد).
  const seen = new Set<string>();
  out = out.replace(/<a\s([^>]*?)href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (m, pre, href, post, inner) => {
    const v = ROTATE[href];
    if (!v) return m;
    if (seen.has(href)) return inner;
    seen.add(href);
    const t = strip(inner);
    const r = rotated(href, t, path);
    return r === t ? m : `<a ${pre}href="${href}"${post}>${r}</a>`;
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
