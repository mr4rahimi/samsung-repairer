import site from '../data/site.json';
import { applyExtrasRules } from './linkrules';
import teamData from '../data/team.json';

export { site };
export type Person = (typeof teamData.people)[number];
export const people: Person[] = teamData.people;
export const person = (id?: string | null) => people.find((p) => p.id === id) ?? null;
export const abs = (path: string) => site.url + encodeURI(decodeURI(path));

/** extras هر صفحه: بلوک‌های قالبی که استخراج‌گر از سایت قبلی جدا کرد. */
const extrasFiles = import.meta.glob('../data/extras/*.json', { eager: true, import: 'default' }) as Record<string, any>;
export const extrasFor = (path: string) => {
  const slug = path === '/' ? 'index' : path.replace(/^\/|\/$/g, '').replace(/\//g, '__');
  return applyExtrasRules(extrasFiles[`../data/extras/${slug}.json`] ?? {}, path);
};

/** ناوبری اصلی — همان پیوندهای هدر سایت قبلی (گراف لینک داخلی حفظ شود). */
export const services = [
  { href: '/samsung-mobile-repairs/', label: 'تعمیر موبایل سامسونگ', short: 'موبایل', icon: 'phone' },
  { href: '/samsung-tablet-repairs/', label: 'تعمیر تبلت سامسونگ', short: 'تبلت', icon: 'tablet' },
  { href: '/samsung-watch-repairs/', label: 'تعمیر ساعت سامسونگ', short: 'ساعت', icon: 'watch' },
  { href: '/samsung-laptop-repairs/', label: 'تعمیر لپ تاپ سامسونگ', short: 'لپ تاپ', icon: 'laptop' },
  { href: '/samsung-monitor-repairs/', label: 'تعمیر مانیتور سامسونگ', short: 'مانیتور', icon: 'monitor' },
  { href: '/samsung-home-appliance-repairs/', label: 'تعمیر لوازم خانگی سامسونگ', short: 'لوازم خانگی', icon: 'home' },
];
export const areas = [
  { href: '/samsung-repair-tehran/', label: 'تهران' },
  { href: '/samsung-repair-aladdin/', label: 'علاالدین' },
  { href: '/samsung-charso-dealership/', label: 'چارسو' },
  { href: '/samsung-repair-motahari/', label: 'مطهری (دفتر مرکزی)' },
  { href: '/samsung-repair-saadat-abad/', label: 'سعادت آباد' },
  { href: '/samsung-repair-in-south/', label: 'جنوب تهران' },
  { href: '/samsung-repair-in-east/', label: 'شرق تهران' },
  { href: '/samsung-repair-in-west-of-tehran/', label: 'غرب تهران' },
  { href: '/samsung-repair-north-tehran/', label: 'شمال تهران' },
  { href: '/samsung-phone-repair-agency-in-jomhuri/', label: 'جمهوری' },
];
export const cities = [
  { href: '/samsung-repair-mashhad/', label: 'مشهد' },
  { href: '/samsung-repair-isfahan/', label: 'اصفهان' },
  { href: '/samsung-repair-shiraz/', label: 'شیراز' },
  { href: '/samsung-repair-agency-in-tabriz/', label: 'تبریز' },
  { href: '/samsung-repair-rasht/', label: 'رشت' },
  { href: '/samsung-repair-qom/', label: 'قم' },
  { href: '/samsung-repair-agency-in-karaj/', label: 'کرج' },
];
