/** اعداد و تاریخ فارسی. متن سایت بدون نیم‌فاصله است (قاعده‌ی کارفرما). */
const FA = '۰۱۲۳۴۵۶۷۸۹';
export const faDigits = (v: string | number) => String(v).replace(/[0-9]/g, (d) => FA[Number(d)]);
export const toman = (n: number) => faDigits(Math.round(n).toLocaleString('en-US').replace(/,/g, '٬')) + ' تومان';

/** «۹ مرداد ۱۴۰۵» از تاریخ ISO؛ تقویم شمسی با Intl (بدون کتابخانه). */
export function jalali(iso?: string | null, withDay = true): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso.replace(' ', 'T') + (/[zZ+]/.test(iso.slice(10)) ? '' : 'Z'));
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Tehran' }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return withDay ? `${get('day')} ${get('month')} ${get('year')}` : `${get('month')} ${get('year')}`;
}

/** تاریخ ISO کامل برای اسکیما و <time datetime>. */
export const isoDate = (s?: string | null) => {
  if (!s) return undefined;
  const d = new Date(s.length === 10 ? s + 'T12:00:00Z' : s.replace(' ', 'T') + (/[zZ+]/.test(s.slice(10)) ? '' : 'Z'));
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

/** نیم‌فاصله در متن تازه ممنوع است؛ این تابع در گارد بیلد هم استفاده می‌شود. */
export const hasZwnj = (s: string) => s.includes('‌');
