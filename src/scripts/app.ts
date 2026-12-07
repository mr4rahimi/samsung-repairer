/**
 * تنها اسکریپت سایت (بدون فریم‌ورک). Astro آن را باندل و defer می‌کند.
 * - منوی کشویی موبایل
 * - برگه‌ی پایین «ثبت سفارش» (dialog)
 * - چت CRM: تنبل‌بار با اولین تعامل یا بیکاری مرورگر؛ دکمه‌ی «چت» نوار پایین آن را باز می‌کند
 * - فرم سفارش بومی → POST /api/public/repair-request (همان API آی‌فریم قبلی CRM)
 * - رویدادهای Umami (phone_click، chat_open، repair_form_submit، price_order_click)
 */
declare global {
  interface Window { umami?: { track: (n: string, d?: Record<string, unknown>) => void }; bartarChat?: { open: () => void; close: () => void } }
}
const track = (name: string, data?: Record<string, unknown>) => { try { window.umami?.track(name, data); } catch { /* آمار نباید صفحه را بشکند */ } };
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* ---------- منوی کشویی ---------- */
const drawer = $('#drawer');
const menuBtn = $('[data-drawer-open]');
const setDrawer = (open: boolean) => {
  if (!drawer) return;
  drawer.toggleAttribute('data-open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  menuBtn?.setAttribute('aria-expanded', String(open));
  document.documentElement.classList.toggle('lock', open);
  if (open) $<HTMLElement>('.drawer-panel a', drawer)?.focus(); else menuBtn?.focus();
};
$$('[data-drawer-open]').forEach((b) => b.addEventListener('click', () => setDrawer(true)));
$$('[data-drawer-close]').forEach((b) => b.addEventListener('click', () => setDrawer(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer?.hasAttribute('data-open')) setDrawer(false); });

/* ---------- برگه‌ی سفارش ---------- */
const sheet = $<HTMLDialogElement>('#order-sheet');
export function openOrder(picked?: { label: string; price?: string }) {
  if (!sheet) return;
  const box = $('[data-picked]', sheet);
  if (box) {
    box.textContent = picked ? `${picked.label}${picked.price ? ` (${picked.price})` : ''}` : '';
    box.dataset.value = picked ? box.textContent : '';
    box.hidden = !picked;
  }
  if (!sheet.open) sheet.showModal();
  document.documentElement.classList.add('lock');
  track('order_open');
}
sheet?.addEventListener('close', () => document.documentElement.classList.remove('lock'));
sheet?.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); }); // کلیک روی پس‌زمینه
document.addEventListener('click', (e) => {
  const t = e.target as Element | null;
  const open = t?.closest<HTMLElement>('[data-order-open]');
  if (open) {
    e.preventDefault();
    const { label, price } = open.dataset;
    openOrder(label ? { label, price } : undefined);
    if (label) track('price_order_click', { item: label });
    return;
  }
  if (t?.closest('[data-order-close]')) sheet?.close();
  const link = t?.closest<HTMLAnchorElement>('a[href]');
  if (link?.getAttribute('href')?.startsWith('tel:')) track('phone_click');
});

/* ---------- چت CRM ---------- */
const CHAT = document.body.dataset;
let chatState: 'idle' | 'loading' | 'ready' = 'idle';
let openWhenReady = false;
function loadChat(openNow = false) {
  openWhenReady ||= openNow;
  if (chatState !== 'idle') { if (openNow && chatState === 'ready') window.bartarChat?.open(); return; }
  chatState = 'loading';
  const s = document.createElement('script');
  s.src = CHAT.chatSrc!;
  s.async = true;
  s.setAttribute('data-key', CHAT.chatKey!);
  s.setAttribute('data-label', 'گفتگو با پشتیبانی سامسونگ');
  s.setAttribute('data-color', '#1428A0');
  s.setAttribute('data-side', 'left');
  const viaAttr = openWhenReady;
  if (viaAttr) s.setAttribute('data-open', '1');
  s.onload = () => { chatState = 'ready'; if (openWhenReady && !viaAttr) window.bartarChat?.open(); };
  document.body.appendChild(s);
}
$$('[data-chat-open]').forEach((b) => b.addEventListener('click', () => { loadChat(true); track('chat_open'); }));
window.addEventListener('bartar-chat:open', () => track('chat_open'));
// مثل سایت قبلی: با اولین تعامل یا وقتی مرورگر بیکار شد (بعد از LCP)، نه در بارگذاری اول
const kick = () => loadChat();
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'scroll']) window.addEventListener(ev, kick, { once: true, passive: true });
window.addEventListener('load', () => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(kick, { timeout: 6000 }) : kick()), 3500));

/* ---------- فرم سفارش ---------- */
const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
const latin = (s: string) => s.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));
const normPhone = (s: string) => { let p = latin(s).replace(/[^\d+]/g, ''); if (p.startsWith('+98')) p = '0' + p.slice(3); else if (p.startsWith('0098')) p = '0' + p.slice(4); else if (p.startsWith('98') && p.length === 12) p = '0' + p.slice(2); else if (p.length === 10 && p.startsWith('9')) p = '0' + p; return p; };

function fieldError(input: HTMLInputElement | HTMLTextAreaElement, msg: string) {
  const err = input.parentElement?.querySelector('.err');
  if (err) err.textContent = msg;
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (msg) { input.setAttribute('aria-describedby', (err as HTMLElement).id ||= `${input.id}-err`); }
}

$$<HTMLFormElement>('[data-order-form]').forEach((form) => {
  const msg = $<HTMLElement>('.form-msg', form)!;
  const btn = $<HTMLButtonElement>('button[type=submit]', form)!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements as unknown as Record<string, HTMLInputElement>;
    const firstName = f.firstName.value.trim(), lastName = f.lastName.value.trim(), phone = normPhone(f.phone.value);
    let bad: HTMLInputElement | null = null;
    const check = (el: HTMLInputElement, ok: boolean, m: string) => { fieldError(el, ok ? '' : m); if (!ok && !bad) bad = el; };
    check(f.firstName, firstName.length >= 2, 'نام را وارد کنید');
    check(f.lastName, lastName.length >= 2, 'نام خانوادگی را وارد کنید');
    check(f.phone, /^09\d{9}$/.test(phone), 'شماره موبایل ۱۱ رقمی و با ۰۹ شروع شود');
    if (bad) { (bad as HTMLInputElement).focus(); return; }

    // قیمت انتخاب‌شده از جدول در ابتدای شرح ایراد می‌آید تا کارشناس بداند مشتری چه دیده است
    const picked = form.querySelector<HTMLElement>('[data-picked]')?.dataset.value;
    const desc = [picked ? `انتخاب از جدول قیمت: ${picked}` : '', f.description?.value.trim() ?? ''].filter(Boolean).join('\n').slice(0, 1000);
    const body = {
      firstName, lastName, phone,
      deviceType: f.deviceType.value, brand: 'سامسونگ', model: f.model.value.trim() || undefined,
      description: desc || undefined, source: form.dataset.source, landingUrl: location.href, website: f.website.value,
    };
    btn.disabled = true; btn.dataset.label ||= btn.textContent ?? ''; btn.textContent = 'در حال ثبت…';
    msg.hidden = true; msg.className = 'form-msg';
    try {
      const r = await fetch(form.dataset.api!, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error?.message || data?.message || 'ثبت درخواست انجام نشد');
      const no = data?.data?.orderNumber ?? data?.orderNumber;
      form.reset();
      form.querySelector<HTMLElement>('[data-picked]')?.setAttribute('hidden', '');
      msg.classList.add('ok');
      msg.innerHTML = `درخواست شما ثبت شد${no ? `؛ شماره پیگیری <b>${String(no).replace(/[<>&]/g, '')}</b>` : ''}. کارشناس ما به زودی تماس می گیرد.`;
      track('repair_form_submit', { source: form.id });
    } catch (err) {
      msg.classList.add('bad');
      const m = err instanceof TypeError ? 'ارتباط با سرور برقرار نشد' : (err as Error).message;
      msg.textContent = `${m}. اگر عجله دارید با ${document.body.dataset.phoneDisplay} تماس بگیرید.`;
    } finally {
      msg.hidden = false; btn.disabled = false; btn.textContent = btn.dataset.label!;
      msg.focus?.();
    }
  });
  // پاک شدن خطا هنگام اصلاح
  form.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.getAttribute('aria-invalid') === 'true') fieldError(t, ''); });
});

/* ---------- جدول قیمت: جستجو و فیلتر (اگر روی صفحه باشد) ---------- */
$$<HTMLElement>('[data-price-filter]').forEach((root) => {
  const input = $<HTMLInputElement>('input[type=search]', root);
  const rows = $$<HTMLElement>('[data-price-row]');
  const empty = $('[data-price-empty]');
  const run = () => {
    const q = latin(input?.value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
    let shown = 0;
    for (const r of rows) { const hit = !q || (r.dataset.search ?? '').includes(q); r.hidden = !hit; if (hit) shown++; }
    $$<HTMLElement>('[data-price-group]').forEach((g) => { g.hidden = !$$('[data-price-row]:not([hidden])', g).length; });
    if (empty) empty.hidden = shown > 0;
  };
  input?.addEventListener('input', run);
});

/* ---------- ویدیو با نمای جایگزین ---------- */
document.addEventListener('click', (e) => {
  const b = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-video]');
  if (!b) return;
  const f = document.createElement('iframe');
  f.src = b.dataset.video!; f.className = 'video-frame'; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true;
  f.title = b.getAttribute('aria-label') ?? 'ویدیو';
  b.replaceWith(f);
});

export {};
