import crypto from 'node:crypto';

/* احراز هویت پنل.
 *
 * تا پیش از این nginx با auth_basic جلوی در را می‌گرفت. کار می‌کرد ولی
 * دیالوگ بومی مرورگر را نشان می‌داد و جای صفحه ورود اختصاصی را می‌گرفت.
 * حالا خود اپ این کار را می‌کند و nginx فقط پراکسی است.
 *
 * رمز به‌صورت scrypt ذخیره می‌شود، نه متن خام. کوکی یک توکن امضاشده با
 * HMAC است که فقط انقضا و نام کاربر را حمل می‌کند — چیزی برای دستکاری
 * ندارد و بدون PANEL_SECRET قابل جعل نیست.
 */

const SECRET = process.env.PANEL_SECRET ?? '';
const USER = process.env.PANEL_USER ?? '';
const HASH = process.env.PANEL_PASSWORD ?? ''; // قالب: scrypt$<salt-hex>$<key-hex>

export const COOKIE = 'panel_session';
const MAX_AGE = 60 * 60 * 12; // ۱۲ ساعت

export function configured(): boolean {
  return Boolean(SECRET && USER && HASH);
}

/** مقایسه در زمان ثابت تا طول تطابق رمز از روی زمان پاسخ لو نرود. */
function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function checkPassword(user: string, pass: string): boolean {
  if (!configured()) return false;
  const userOk = safeEqual(Buffer.from(user), Buffer.from(USER));
  const [scheme, saltHex, keyHex] = HASH.split('$');
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false;
  const derived = crypto.scryptSync(pass, Buffer.from(saltHex, 'hex'), 32);
  const passOk = safeEqual(derived, Buffer.from(keyHex, 'hex'));
  // هر دو همیشه محاسبه می‌شوند تا زمان پاسخ تفاوت کاربر و رمز را لو ندهد.
  return userOk && passOk;
}

const sign = (payload: string) =>
  crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');

export function issue(user: string): string {
  const payload = `${user}.${Date.now() + MAX_AGE * 1000}`;
  return `${Buffer.from(payload).toString('base64url')}.${sign(payload)}`;
}

export function verify(token: string | undefined): boolean {
  if (!token || !configured()) return false;
  const [body, mac] = token.split('.');
  if (!body || !mac) return false;
  let payload: string;
  try { payload = Buffer.from(body, 'base64url').toString(); } catch { return false; }
  const expected = sign(payload);
  if (!safeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  const expiry = Number(payload.split('.')[1]);
  return Number.isFinite(expiry) && Date.now() < expiry;
}

/* دامنه‌ی کوکی — همین یک خط است که «یک بار ورود برای همه‌ی سایت‌ها» را
 * ممکن می‌کند.
 *
 * بدون آن، کوکی host-only است: مرورگر کوکی panel.6fx.ir را برای
 * panel-hp.6fx.ir نمی‌فرستد و محتواگذار باید برای هر سایت دوباره لاگین کند.
 * با `.6fx.ir` کوکی روی همه‌ی زیردامنه‌ها معتبر است.
 *
 * ⚠️ باید در همه‌ی پنل‌ها یکی باشد، درست مثل PANEL_SECRET. اگر یکی از اپ‌ها
 * این را نداشته باشد، کوکیِ host-only صادر می‌کند که در بقیه کار نمی‌کند —
 * و چون فقط «گاهی» می‌شکند، عیب‌یابی‌اش سخت است. */
const COOKIE_DOMAIN = process.env.PANEL_COOKIE_DOMAIN || undefined;

export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE,
  ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
};
