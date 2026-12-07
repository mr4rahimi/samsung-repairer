/** صفحه ی مقاله: نوار پیشرفت مطالعه، درصد و سرتیتر فعال فهرست مطالب، کپی لینک و برگشت به بالا. */
const FA = '۰۱۲۳۴۵۶۷۸۹';
const fa = (n: number) => String(n).replace(/\d/g, (x) => FA[+x]);
const body = document.getElementById('article-body');
const bars = [...document.querySelectorAll<HTMLElement>('[data-progress-bar]')];
const pct = document.querySelector<HTMLElement>('[data-progress-pct]');
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc]')];
const heads = [...new Set(links.map((a) => a.dataset.toc!))].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
const top = document.querySelector<HTMLButtonElement>('[data-to-top]');
let active = '', raf = 0;

const calc = () => {
  if (body) {
    const r = body.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, -r.top / Math.max(r.height - innerHeight * .6, 1)));
    bars.forEach((b) => (b.style.transform = `scaleX(${p})`));
    if (pct) pct.textContent = `${fa(Math.round(p * 100))}٪`;
  }
  let cur = '';
  for (const h of heads) if (h.getBoundingClientRect().top < 140) cur = h.id;
  if (cur !== active) {
    active = cur;
    links.forEach((a) => a.classList.toggle('on', a.dataset.toc === cur));
    // فهرست بسته ی دسکتاپ: نام بخشی که الان خوانده می شود
    const now = document.querySelector<HTMLElement>('[data-toc-now]');
    const a = links.find((l) => l.dataset.toc === cur);
    if (now && a) now.textContent = a.textContent!.replace(/^[۰-۹]+/, '').trim();
  }
  top?.classList.toggle('show', scrollY > 900);
};
const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(calc); };
addEventListener('scroll', on, { passive: true });
addEventListener('resize', on);
calc();

// انتخاب از فهرست (موبایل و دسکتاپ)، فهرست را می بندد
document.querySelectorAll<HTMLAnchorElement>('.art-mtoc a, .art-tocbox a').forEach((a) => a.addEventListener('click', () => a.closest('details')?.removeAttribute('open')));

top?.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));

document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href.split('#')[0]); } catch { return; }
  b.classList.add('done'); b.setAttribute('aria-label', 'لینک کپی شد');
  setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', 'کپی لینک مقاله'); }, 2000);
}));
export {};
