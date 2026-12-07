/** صفحه ی مقاله ها: اسلایدر پرخواننده ترین ها، نمای شبکه/فهرست، فیلتر موضوع، جستجو و مرتب سازی.
 *  داده ی فیلتر (/blog/posts.json) فقط با اولین فیلتر گرفته می شود؛ فیلترها در آدرس (?topic=&q=&sort=) می نشینند. */
type P = { p: string; t: string; e: string; i: string; d: string; dt: string; r: number; k: string; c: number };
const FA = '۰۱۲۳۴۵۶۷۸۹';
const fa = (n: number | string) => String(n).replace(/\d/g, (x) => FA[+x]);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
// یکدست کردن متن فارسی برای جستجو (ی/ک عربی، نیم فاصله، ارقام)
const norm = (s: string) => s.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[‌‏]/g, ' ').replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/\s+/g, ' ').trim();

// ── اسلایدر ──
const slider = document.querySelector<HTMLElement>('[data-mag-slider]');
if (slider) {
  const track = slider.querySelector<HTMLElement>('.mag-track')!;
  const slides = [...track.children] as HTMLElement[];
  const bars = [...slider.querySelectorAll<HTMLAnchorElement>('.mag-bars a')];
  const num = slider.querySelector<HTMLElement>('[data-mag-num]')!;
  let cur = 0, timer = 0;
  const go = (i: number, smooth = true) => {
    cur = (i + slides.length) % slides.length;
    // RTL: لبه ی راست اسلاید با لبه ی راست قاب هم تراز شود (مستقل از علامت scrollLeft و بی تکان عمودی صفحه)
    const delta = slides[cur].getBoundingClientRect().right - track.getBoundingClientRect().right;
    track.scrollBy({ left: delta, behavior: smooth ? 'smooth' : 'auto' });
  };
  const mark = (i: number) => { cur = i; bars.forEach((b, k) => b.classList.toggle('on', k === i)); num.textContent = fa(String(i + 1).padStart(2, '0')); };
  // اسلاید فعال = اسلایدی که بیشترین بخشش دیده می شود
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > .6) mark(slides.indexOf(e.target as HTMLElement)); }), { root: track, threshold: [.6] });
  slides.forEach((s) => io.observe(s));
  slider.querySelectorAll<HTMLButtonElement>('.mag-arrow').forEach((b) => b.addEventListener('click', () => { go(cur + Number(b.dataset.dir)); restart(); }));
  bars.forEach((b, k) => b.addEventListener('click', (ev) => { ev.preventDefault(); go(k); restart(); }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const restart = () => { clearInterval(timer); if (!reduce) timer = window.setInterval(() => { if (!document.hidden) go(cur + 1); }, 6500); };
  slider.addEventListener('pointerenter', () => clearInterval(timer));
  slider.addEventListener('pointerleave', restart);
  slider.addEventListener('focusin', () => clearInterval(timer));
  restart();
}

// ── فهرست ──
const root = document.querySelector<HTMLElement>('[data-mag]');
if (root) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const grids = () => root.querySelectorAll<HTMLElement>('.mag-grid');
  const viewBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-view]')];
  const setView = (v: string) => {
    grids().forEach((g) => g.classList.toggle('is-list', v === 'list'));
    viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  };
  try { setView(localStorage.getItem('mag-view') || 'grid'); } catch { /* حالت خصوصی */ }
  viewBtns.forEach((b) => b.addEventListener('click', () => { setView(b.dataset.view!); try { localStorage.setItem('mag-view', b.dataset.view!); } catch { /* */ } }));

  const topics = [...root.querySelectorAll<HTMLButtonElement>('[data-topic]')];
  const labels = Object.fromEntries(topics.map((b) => [b.dataset.topic!, b.firstChild!.textContent!.trim()]));
  const q = $<HTMLInputElement>('[data-mag-q]');
  const sort = $<HTMLSelectElement>('[data-mag-sort]');
  const paged = $('[data-mag-paged]'), results = $('[data-mag-results]'), listEl = $('[data-mag-list]');
  const info = $('[data-mag-info]'), count = $('[data-mag-count]'), empty = $('[data-mag-empty]'), more = $<HTMLButtonElement>('[data-mag-more]');
  const state = { topic: '', q: '', sort: '' };
  let data: P[] | null = null, shown = 0, matched: P[] = [];
  const STEP = 12;

  const card = (x: P, i: number) => `<article class="mcard" style="--d:${Math.min(i % STEP, 8) * 50}ms">
  <span class="mcard-img" aria-hidden="true">${x.i ? `<img src="${esc(x.i)}" alt="" width="525" height="270" loading="lazy" decoding="async">` : '<span class="mcard-ph"></span>'}</span>
  <div class="mcard-box"><h3 class="mcard-title"><a href="${esc(x.p)}">${esc(x.t)}</a></h3>${x.e ? `<p class="mcard-ex">${esc(x.e)}</p>` : ''}
  <div class="mcard-foot"><span class="mcard-topic">${esc(labels[x.k] ?? '')}</span>${x.d ? `<time datetime="${x.dt}">${esc(x.d)}</time>` : ''}${x.r ? `<span class="mcard-rt">${fa(x.r)} دقیقه</span>` : ''}<span class="mcard-go" aria-hidden="true">مطالعه</span></div></div>
</article>`;

  const renderMore = () => {
    listEl.insertAdjacentHTML('beforeend', matched.slice(shown, shown + STEP).map((x, i) => card(x, shown + i)).join(''));
    shown = Math.min(shown + STEP, matched.length);
    more.hidden = shown >= matched.length;
  };

  const syncUrl = () => {
    const u = new URL(location.href);
    for (const k of ['topic', 'q', 'sort'] as const) state[k] ? u.searchParams.set(k, state[k]) : u.searchParams.delete(k);
    history.replaceState(null, '', u.pathname + u.search);
  };

  let req = 0;
  const apply = async () => {
    topics.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topic === state.topic)));
    syncUrl();
    const active = !!(state.topic || state.q || state.sort);
    paged.hidden = active; results.hidden = !active; info.hidden = !active;
    if (!active) return;
    const id = ++req;
    if (!data) {
      root.classList.add('is-loading');
      try { data = await (await fetch('/blog/posts.json')).json(); } catch { root.classList.remove('is-loading'); return; }
      root.classList.remove('is-loading');
    }
    if (id !== req) return;
    const words = norm(state.q).split(' ').filter(Boolean);
    matched = data!.filter((x) => (!state.topic || x.k === state.topic) && (!words.length || words.every((w) => norm(`${x.t} ${x.e}`).includes(w))));
    if (state.sort === 'popular') matched.sort((a, b) => b.c - a.c);
    else if (state.sort === 'new') matched.sort((a, b) => b.dt.localeCompare(a.dt));
    count.textContent = `${fa(matched.length)} مقاله${state.topic ? ` در «${labels[state.topic]}»` : ''}${state.q ? ` برای «${state.q}»` : ''}`;
    listEl.innerHTML = ''; shown = 0;
    empty.hidden = matched.length > 0;
    renderMore();
  };

  topics.forEach((b) => b.addEventListener('click', () => { state.topic = b.dataset.topic!; apply(); }));
  sort.addEventListener('change', () => { state.sort = sort.value; apply(); });
  let t = 0;
  q.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(() => { state.q = q.value.trim(); apply(); }, 300); });
  more.addEventListener('click', renderMore);
  $('[data-mag-reset]').addEventListener('click', () => { state.topic = state.q = state.sort = ''; q.value = ''; sort.value = ''; apply(); });

  // ورود با فیلتر در آدرس (مثلا از برچسب موضوع صفحه ی مقاله)
  const sp = new URLSearchParams(location.search);
  // پیوند موضوع از صفحه ی مقاله: /blog/#topic-repair (بدون پارامتر، تا آدرس تازه ای برای خزنده ساخته نشود)
  const fromHash = location.hash.startsWith('#topic-') ? location.hash.slice(7) : '';
  const want = sp.get('topic') || fromHash;
  state.topic = topics.some((b) => b.dataset.topic === want) ? want : '';
  state.q = sp.get('q') ?? ''; q.value = state.q;
  state.sort = ['popular', 'new'].includes(sp.get('sort') ?? '') ? sp.get('sort')! : ''; sort.value = state.sort;
  if (state.topic || state.q || state.sort) apply();
}
export {};
