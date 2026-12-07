/* تم شیشه‌ای مشترک پنل.
 *
 * Keystatic کلاس‌هایش هش‌شده‌اند (`kui-10nr4ej`) و بین نسخه‌ها عوض می‌شوند،
 * پس هدف گرفتن المان‌ها شکننده است. به‌جایش دو کار می‌کنیم:
 *   ۱. طرح تیره‌ی خودش را اجباری می‌کنیم (`kui-scheme--dark`)
 *   ۲. فقط «توکن‌های رنگ» را بازنویسی می‌کنیم که رابط پایدارترند
 * سطح‌ها نیمه‌شفاف می‌شوند تا پس‌زمینه از پشتشان دیده شود.
 */

/** پس‌زمینه‌ی مشترک همه صفحات پنل. */
export const BACKDROP = `
  background-color: #07080c;
  background-image:
    radial-gradient(58% 44% at 12% 8%,  rgba(34,128,124,.30), transparent 62%),
    radial-gradient(52% 46% at 88% 14%, rgba(126,66,180,.30), transparent 64%),
    radial-gradient(60% 50% at 74% 96%, rgba(190,40,90,.20),  transparent 66%);
  background-attachment: fixed;
`;

/** CSS ای که داخل صفحه‌های Keystatic تزریق می‌شود. */
export const KEYSTATIC_CSS = `
:root, .kui-theme {
  /* مقیاس slate ستون فقرات سطح‌های Keystatic است. شفافش می‌کنیم تا
     پس‌زمینه از پشت پنل‌ها دیده شود و حس شیشه بگیرد. */
  --kui-color-scale-slate1: rgba(255,255,255,.045) !important;
  --kui-color-scale-slate2: rgba(255,255,255,.065) !important;
  --kui-color-scale-slate3: rgba(255,255,255,.085) !important;
  --kui-color-scale-slate4: rgba(255,255,255,.11)  !important;
  --kui-color-scale-slate5: rgba(255,255,255,.15)  !important;
  --kui-color-scale-slate6: rgba(255,255,255,.20)  !important;
  --kui-color-scale-slate7: rgba(255,255,255,.30)  !important;
  --kui-color-scale-slate8: rgba(255,255,255,.42)  !important;
  --kui-color-scale-slate9: rgba(255,255,255,.58)  !important;
  --kui-color-scale-slate10: rgba(255,255,255,.78) !important;
  --kui-color-scale-slate11: #f2f4f8 !important;
}

html.kui-theme, html { ${BACKDROP} }
body { background: transparent !important; }

/* ظرف‌های اصلی نباید رنگ مات بگذارند، وگرنه گرادیان دیده نمی‌شود. */
body > div, body > div > div { background-color: transparent !important; }

/* هرچه از توکن سطح رنگ می‌گیرد، بلور شیشه‌ای هم بگیرد. */
[class*="kui-"][class*="kui-"] { backdrop-filter: none; }
aside, nav, header, [role="dialog"], [role="listbox"], [role="menu"] {
  backdrop-filter: blur(22px) saturate(120%) !important;
  -webkit-backdrop-filter: blur(22px) saturate(120%) !important;
}
[role="dialog"], [role="listbox"], [role="menu"] {
  background-color: rgba(16,18,26,.82) !important;
  border: 1px solid rgba(255,255,255,.14) !important;
}

/* فیلدها و دکمه‌ها گردتر و شیشه‌ای‌تر */
input:not([type="checkbox"]):not([type="radio"]), textarea, select, button {
  border-radius: 10px !important;
}
input:not([type="checkbox"]):not([type="radio"]), textarea {
  background-color: rgba(255,255,255,.06) !important;
  border-color: rgba(255,255,255,.18) !important;
  color: #f2f4f8 !important;
}
input::placeholder, textarea::placeholder { color: rgba(255,255,255,.45) !important; }

/* اکسنت آبی */
:root, .kui-theme {
  --kui-color-alias-border-focused: #2f81f7 !important;
  --kui-color-alias-border-selected: #2f81f7 !important;
  --kui-color-alias-foreground-focused: #79b8ff !important;
  --kui-color-alias-foreground-selected: #79b8ff !important;
  --kui-color-alias-background-selected: rgba(255,77,94,.16) !important;
  --kui-color-alias-background-selected-hovered: rgba(255,77,94,.24) !important;
  --kui-color-foreground-accent: #79b8ff !important;
}

/* نوار برگشت به فهرست سایت‌ها — Keystatic راه خروج ندارد. */
#panel-bar {
  /* پایین-چپ: بالا-چپ لوگوی Keystatic است و بالا-راست جستجو و Add. */
  position: fixed; bottom: 0; left: 0; direction: rtl;
  z-index: 999; display: flex; gap: .5rem; align-items: center;
  padding: .4rem .7rem; margin: .55rem;
  border-radius: 10px;
  background: rgba(16,18,26,.72);
  border: 1px solid rgba(255,255,255,.16);
  backdrop-filter: blur(18px);
  font: 600 .78rem/1 Vazirmatn, system-ui, sans-serif;
}
#panel-bar a, #panel-bar button {
  color: #d8dde6; text-decoration: none; cursor: pointer;
  background: none; border: 0; font: inherit; padding: .2rem .3rem;
}
#panel-bar a:hover, #panel-bar button:hover { color: #fff; }
#panel-bar span { color: #5b6474; }
`;

/** نوار کوچک بالا-راست: Keystatic خودش راه برگشت و خروج ندارد.
 *
 *  «سایت‌ها» و «خروج» به panel.6fx.ir می‌روند چون مشترک‌اند (یک ورود، یک
 *  فهرست). «انتشار» مسیر محلی همین اپ است — وگرنه دکمه‌ی انتشار این سایت،
 *  بیلد و دیپلوی ایسوس را اجرا می‌کرد. */
const HUB = process.env.PANEL_HUB_URL || 'https://panel.6fx.ir';

export const PANEL_BAR = `
<div id="panel-bar">
  <a href="${HUB}/panel">→ سایت‌ها</a>
  <span>·</span>
  <a href="/panel/publish">انتشار</a>
  <span>·</span>
  <button onclick="fetch('${HUB}/api/logout',{method:'POST',credentials:'include'}).then(()=>location.href='${HUB}/login')">خروج</button>
</div>`;

/** Keystatic کلاس طرح را زمان اجرا روی <html> می‌گذارد و پیش‌فرضش روشن است.
 *  ناظر لازم است چون React بعد از هر رندر دوباره کلاس‌ها را می‌نویسد. */
export const FORCE_DARK = `
(function(){
  var el = document.documentElement;
  function dark(){ if(!el.classList.contains('kui-scheme--dark')) el.classList.add('kui-scheme--dark'); }
  dark();
  new MutationObserver(dark).observe(el, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('DOMContentLoaded', dark);
})();
`;
