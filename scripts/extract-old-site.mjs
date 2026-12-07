/* استخراج محتوای سایت فعلی (خروجی ایستای Next در old-site/samsung) به فایل‌های محتوای آسترو.
 *
 * فقط یک بار در مهاجرت اجرا می‌شود (و هر بار که بخواهیم دوباره از صفر بسازیم).
 * اصل: «تعویض قالب، نه تعویض محتوا» — متن، تیترها، لینک‌ها، تصاویر و متای هر صفحه
 * عیناً منتقل می‌شوند. فقط ویژگی‌های زائد HTML (data-*، style، کلاس‌های تیلویند و
 * بسته‌بندی‌های کپی‌شده از ChatGPT) حذف می‌شوند.
 *
 * خروجی:
 *   src/content/articles/<slug>.md   مقاله‌ها (Article)
 *   src/content/pages/<slug>.md      صفحات خدمت، شهر و اطلاعاتی (prose-fa)
 *   src/data/extras/<slug>.json      بلوک‌های قالبی هر صفحه (جعبه‌ها، شهرها، منبع رسمی…)
 *   src/data/team.json               تیم و نویسنده‌ها از صفحات پروفایل
 *   reference/special/<slug>.html    بدنه‌ی خام صفحات ویژه (خانه، تماس، نمونه کار…) برای بازسازی دستی
 *   reference/manifest.json          فهرست همه‌ی آدرس‌ها و نوع هرکدام
 *
 *   node scripts/extract-old-site.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse, parseFragment, serialize } from 'parse5';
import yaml from 'js-yaml';

const ROOT = 'old-site/samsung';
const SITE = 'https://samsung-repairer.ir';
const out = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };

// ---------- ابزار parse5 ----------
const attr = (n, k) => (n?.attrs || []).find((a) => a.name === k)?.value ?? '';
const text = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join(''));
const clean = (s) => s.replace(/\s+/g, ' ').trim();
const els = (n) => (n.childNodes || []).filter((c) => c.tagName);
const find = (n, f) => { if (!n) return null; if (f(n)) return n; for (const c of n.childNodes || []) { const r = find(c, f); if (r) return r; } return null; };
const findAll = (n, f, acc = []) => { if (!n) return acc; if (f(n)) acc.push(n); for (const c of n.childNodes || []) findAll(c, f, acc); return acc; };
const hasClass = (n, c) => attr(n, 'class').split(/\s+/).includes(c);
const cls = (n) => attr(n, 'class');

// ویژگی‌هایی که در بدنه نگه داشته می‌شوند؛ بقیه (data-*، style، class تیلویند…) حذف
const KEEP_ATTR = new Set(['href', 'src', 'alt', 'width', 'height', 'title', 'id', 'colspan', 'rowspan', 'start', 'open', 'target', 'rel', 'loading', 'decoding', 'allowfullscreen', 'referrerpolicy', 'scope']);
const KEEP_CLASS = new Set(['table-wrap', 'samsung-series-comparison']);
// بسته‌بندی‌های کپی‌شده از رابط ChatGPT — باز می‌شوند (فرزندانشان می‌مانند)
const isJunkWrapper = (n) => n.tagName === 'div' && (attr(n, 'data-message-id') || /markdown|text-message|thread-content|flex-col|min-h-8|juice:|whitespace-normal/.test(cls(n)));

function cleanTree(n) {
  const kids = [];
  for (const c of n.childNodes || []) {
    if (c.nodeName === '#comment') continue;
    if (c.tagName === 'svg' || c.tagName === 'script' || c.tagName === 'style') continue;
    if (c.tagName && isJunkWrapper(c)) { cleanTree(c); for (const g of c.childNodes) { g.parentNode = n; kids.push(g); } continue; }
    if (c.tagName) {
      c.attrs = c.attrs.filter((a) => {
        if (a.name === 'class') { a.value = a.value.split(/\s+/).filter((k) => KEEP_CLASS.has(k)).join(' '); return !!a.value; }
        if (a.name === 'dir') return a.value === 'ltr';
        return KEEP_ATTR.has(a.name);
      });
      cleanTree(c);
    }
    kids.push(c);
  }
  n.childNodes = kids;
}
const inner = (n) => { const copy = parseFragment(serialize(n)); cleanTree(copy); return serialize(copy).trim(); };

// ---------- داده‌های کمکی ----------
const sitemapUrls = [...fs.readFileSync(`${ROOT}/sitemap.xml`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeURIComponent(new URL(m[1]).pathname));
const lastmod = Object.fromEntries([...fs.readFileSync(`${ROOT}/sitemap.xml`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [decodeURIComponent(new URL(m[1]).pathname), m[2] || null]));

// فهرست وبلاگ: دسته، زمان مطالعه، تصویر کارت و ترتیب
const blogIndex = {};
const blogOrder = [];
for (const f of fs.readdirSync(`${ROOT}/data/blog`).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))) {
  const d = JSON.parse(fs.readFileSync(`${ROOT}/data/blog/${f}`, 'utf8'));
  for (const p of d.posts) { blogIndex[decodeURIComponent(p.slug)] = p; blogOrder.push(decodeURIComponent(p.slug)); }
}

const ldBlocks = (html) => [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(Boolean);
const ldItems = (blocks) => blocks.flatMap((b) => (Array.isArray(b) ? b : b['@graph'] ? b['@graph'] : [b]));
const typeIs = (it, t) => [].concat(it['@type'] || []).includes(t);
const idFromUrl = (u) => (u || '').replace(SITE, '').replace(/#.*$/, '').split('/').filter(Boolean).pop() || null;
const meta = (html, re) => (html.match(re) || [])[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'") ?? null;
const slugOf = (p) => (p === '/' ? 'index' : p.replace(/^\/|\/$/g, '').replace(/\//g, '__'));

const manifest = [];
const team = {};
const warnings = [];

// ---------- هر صفحه ----------
for (const p of [...sitemapUrls, '/404/']) {
  const file = p === '/404/' ? `${ROOT}/404.html` : path.join(ROOT, p, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const doc = parse(html);
  const main = find(doc, (n) => n.tagName === 'main');
  const items = ldItems(ldBlocks(html));
  const slug = slugOf(p);

  const head = {
    title: clean(text(find(doc, (n) => n.tagName === 'title') || { nodeName: '#text', value: '' })),
    description: meta(html, /<meta name="description" content="([^"]*)"/),
    robots: meta(html, /<meta name="robots" content="([^"]*)"/),
    canonical: meta(html, /<link rel="canonical" href="([^"]*)"/),
    ogTitle: meta(html, /<meta property="og:title" content="([^"]*)"/),
    ogDescription: meta(html, /<meta property="og:description" content="([^"]*)"/),
    ogImage: meta(html, /<meta property="og:image" content="([^"]*)"/),
    ogType: meta(html, /<meta property="og:type" content="([^"]*)"/),
  };
  if (head.canonical && decodeURIComponent(new URL(head.canonical).pathname) !== p && p !== '/404/') warnings.push(`canonical ${p} -> ${head.canonical}`);

  const h1 = clean(text(find(main, (n) => n.tagName === 'h1') || { nodeName: '#text', value: '' }));
  const bc = items.find((it) => typeIs(it, 'BreadcrumbList'));
  const breadcrumb = bc ? bc.itemListElement.map((li) => ({ name: li.name, href: decodeURIComponent(new URL(li.item).pathname) })) : [];
  const article = items.find((it) => typeIs(it, 'Article'));
  const webpage = items.find((it) => typeIs(it, 'WebPage') || typeIs(it, 'AboutPage') || typeIs(it, 'ContactPage'));
  const service = items.find((it) => typeIs(it, 'Service') && it.url && decodeURIComponent(new URL(it.url).pathname) === p);
  const profile = items.find((it) => typeIs(it, 'ProfilePage'));
  const prose = find(main, (n) => cls(n) === 'prose-fa');

  const kind = article ? 'article' : profile ? 'profile' : prose ? 'page' : 'special';
  manifest.push({ path: p, slug, kind, title: head.title });

  // ----- صفحات ویژه: بدنه‌ی خام برای بازسازی دستی -----
  if (kind === 'special') {
    out(`reference/special/${slug}.html`, serialize(main));
    out(`reference/special/${slug}.json`, JSON.stringify({ path: p, head, h1, breadcrumb, jsonld: ldBlocks(html) }, null, 1));
    continue;
  }

  // ----- پروفایل‌ها (تیم و نویسنده‌ها) -----
  if (kind === 'profile') {
    const person = items.find((it) => typeIs(it, 'Person') && it.url && decodeURIComponent(new URL(it.url).pathname) === p) || profile.mainEntity || {};
    const sections = findAll(main, (n) => n.tagName === 'section');
    const about = sections.find((s) => /درباره/.test(text(find(s, (n) => n.tagName === 'h2') || { nodeName: '#text', value: '' })));
    const skills = sections.find((s) => /تخصص/.test(text(find(s, (n) => n.tagName === 'h2') || { nodeName: '#text', value: '' })));
    const hero = find(main, (n) => n.tagName === 'h1')?.parentNode;
    const heroPs = hero ? els(hero).filter((c) => c.tagName === 'p').map((c) => clean(text(c))) : [];
    const id = p.split('/').filter(Boolean).pop();
    team[id] = {
      id,
      section: p.startsWith('/team/') ? 'team' : 'authors',
      path: p,
      name: h1,
      jobTitle: person.jobTitle || heroPs[0] || '',
      heroLine: heroPs[1] || '',
      knowsAbout: person.knowsAbout || [],
      sameAs: person.sameAs || [],
      image: person.image || null,
      about: about ? els(about).filter((c) => c.tagName === 'p').map((c) => inner(c).replace(/^<p>|<\/p>$/g, '')) : [],
      skills: skills ? findAll(skills, (n) => n.tagName === 'li').map((li) => clean(text(li))) : [],
      seo: { title: head.title, description: head.description, ogTitle: head.ogTitle },
    };
    continue;
  }

  // ----- مقاله‌ها و صفحات متنی -----
  const col = find(main, (n) => cls(n).startsWith('min-w-0'));
  const blocks = col ? els(col) : [];
  const heroBox = find(main, (n) => cls(n).startsWith('bg-gradient-to-b'));
  const badges = heroBox ? findAll(find(heroBox, (n) => n.tagName === 'ul') || { childNodes: [] }, (n) => n.tagName === 'li').map((li) => clean(text(li))) : [];
  const heroLead = heroBox ? findAll(heroBox, (n) => n.tagName === 'p' && !find(n, (m) => m.tagName === 'a' && attr(m, 'href').startsWith('tel:'))).map((x) => clean(text(x))).filter(Boolean) : [];

  const fm = {
    title: head.title,
    description: head.description,
    h1,
    path: p,
    robots: head.robots || 'index, follow',
  };
  if (head.ogTitle && head.ogTitle !== head.title) fm.ogTitle = head.ogTitle;
  if (head.ogDescription && head.ogDescription !== head.description) fm.ogDescription = head.ogDescription;

  // تصویر شاخص
  const featured = blocks.find((b) => b.tagName === 'img');
  const bi = blogIndex[p.replace(/^\/|\/$/g, '')];
  if (featured) fm.image = { src: attr(featured, 'src'), alt: attr(featured, 'alt'), width: Number(attr(featured, 'width')) || null, height: Number(attr(featured, 'height')) || null };
  else if (bi?.thumb) fm.image = { src: bi.thumb.src, alt: bi.thumb.alt, width: bi.thumb.width, height: bi.thumb.height };
  if (head.ogImage && !head.ogImage.endsWith('/og-default.webp') && head.ogImage.replace(SITE, '') !== fm.image?.src) fm.ogImage = head.ogImage.replace(SITE, '');

  if (article) {
    fm.pubDate = article.datePublished;
    fm.modDate = article.dateModified;
    fm.author = idFromUrl(article.author?.['@id'] || article.author?.url);
    fm.reviewer = idFromUrl(webpage?.reviewedBy?.url || webpage?.reviewedBy?.['@id']) || null;
    if (webpage?.lastReviewed) fm.lastReviewed = webpage.lastReviewed;
    fm.categories = bi?.categories || [];
    fm.readingTime = bi?.readingTime ?? null;
    fm.excerpt = bi?.excerpt ?? null;
    fm.headline = article.headline !== h1 ? article.headline : undefined;
  } else {
    if (service) fm.service = { name: service.name, serviceType: service.serviceType, areaServed: service.areaServed ?? null };
    if (webpage?.reviewedBy) fm.reviewer = idFromUrl(webpage.reviewedBy.url || webpage.reviewedBy['@id']);
    if (webpage?.lastReviewed) fm.lastReviewed = webpage.lastReviewed;
    if (webpage?.dateModified) fm.modDate = webpage.dateModified;
    if (webpage?.datePublished) fm.pubDate = webpage.datePublished;
    fm.pageType = [].concat(webpage?.['@type'] || 'WebPage')[0];
    if (badges.length) fm.badges = badges;
  }
  fm.lastmod = lastmod[p] || null;
  fm.breadcrumb = breadcrumb;

  // پرسش‌های متداول
  const faqSec = blocks.find((b) => b.tagName === 'section' && /پرسش/.test(attr(b, 'aria-label') + text(find(b, (n) => n.tagName === 'h2') || { nodeName: '#text', value: '' })));
  if (faqSec) {
    fm.faq = findAll(faqSec, (n) => n.tagName === 'details').map((d) => {
      const q = clean(text(find(d, (n) => n.tagName === 'summary')));
      const a = els(d).filter((c) => c.tagName !== 'summary').map(inner).join('');
      return { q, a: a.replace(/^<div>([\s\S]*)<\/div>$/, '$1') };
    });
    const faqLd = items.find((it) => typeIs(it, 'FAQPage'));
    if (faqLd && faqLd.mainEntity.length !== fm.faq.length) warnings.push(`faq count ${p}: html ${fm.faq.length} ld ${faqLd.mainEntity.length}`);
  }

  // بلوک‌های قالبی → extras
  const extras = {};
  for (const b of blocks) {
    if (b === featured || b === prose || b === faqSec) continue;
    const h2 = clean(text(find(b, (n) => /^h[23]$/.test(n.tagName || '')) || { nodeName: '#text', value: '' }));
    const t = clean(text(b));
    const links = findAll(b, (n) => n.tagName === 'a' && attr(n, 'href').startsWith('/')).map((a) => ({ href: decodeURIComponent(attr(a, 'href')), text: clean(text(a)) }));
    if (/جواب نداد/.test(h2)) extras.ifNotSolved = { intro: clean(text(find(b, (n) => n.tagName === 'p'))), links };
    else if (/مشکل مشابهی/.test(t)) extras.ctaSimilar = true;
    else if (/خدمت مرتبط/.test(t)) extras.relatedService = { html: inner(b), links };
    else if (/نویسنده|بازبینی فنی/.test(t) && b.tagName === 'div') extras.bylineCards = links.map((l) => l.href);
    else if (/منبع رسمی/.test(t)) extras.officialSource = { html: inner(b), links: findAll(b, (n) => n.tagName === 'a').map((a) => ({ href: attr(a, 'href'), text: clean(text(a)) })) };
    else if (/دیگر شهرهای تحت پوشش/.test(h2)) extras.otherCities = { title: h2, links };
    else if (/زیرمجموعه|پوشش داده/.test(t) && b.tagName === 'section') extras.subServices = { html: inner(b), links };
    else if (b.tagName === 'p' && /شعبه|نشانی/.test(t)) extras.note = { html: inner(b), links };
    else if (/این خدمت بخشی از/.test(h2)) extras.parentHub = { title: h2, html: inner(b), links };
    else if (b.tagName === 'script') continue;
    else (extras.other ||= []).push({ tag: b.tagName, html: inner(b) });
  }
  // مقالات مرتبط (بیرون از ستون اصلی)
  const rel = find(main, (n) => attr(n, 'id') === 'related-title')?.parentNode;
  if (rel) extras.related = findAll(rel, (n) => n.tagName === 'article').map((a) => decodeURIComponent(attr(find(a, (m) => m.tagName === 'a'), 'href')));
  if (heroLead.length) extras.heroLead = heroLead;

  const body = prose ? inner(prose).replace(/^<div>([\s\S]*)<\/div>$/, '$1') : '';
  for (const k of Object.keys(fm)) if (fm[k] === undefined) delete fm[k];
  const md = `---\n${yaml.dump(fm, { lineWidth: -1, noRefs: true })}---\n${body}\n`;
  out(`src/content/${kind === 'article' ? 'articles' : 'pages'}/${slug}.md`, md);
  out(`src/data/extras/${slug}.json`, JSON.stringify(extras, null, 1));
}

out('src/data/team.json', JSON.stringify({ people: Object.values(team) }, null, 1));
out('src/data/blog-order.json', JSON.stringify(blogOrder, null, 1));
out('reference/manifest.json', JSON.stringify(manifest, null, 1));
const count = manifest.reduce((a, m) => ((a[m.kind] = (a[m.kind] || 0) + 1), a), {});
console.log('✓ extract:', count, 'team', Object.keys(team).length);
if (warnings.length) console.log('⚠', warnings.length, 'warnings\n ' + warnings.slice(0, 30).join('\n '));
