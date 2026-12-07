/** داده‌ی ساختاریافته — قواعد docs/14 §۱۴.۱۰ فاز ۱ بند «د».
 *
 * - یک نام ثابت برای سایت: «نمایندگی تعمیرات سامسونگ» (تأیید کاربر ۰۹/۱۶).
 * - Organization و LocalBusiness کامل فقط در خانه، تماس و صفحه‌ی شعبه‌ها؛ بقیه با @id ارجاع.
 * - دو شعبه همان @idهای قبلی (#branch-motahari، #branch-saadat-abad).
 * - HowTo ممنوع (گوگل نمایش نمی‌دهد). aggregateRating روی LocalBusiness ممنوع (نظر خودنوشته).
 * - هر سؤال FAQPage باید عیناً روی صفحه باشد.
 */
import { site, person, abs } from './site';
import { isoDate } from './fa';

const ORG = `${site.url}/#organization`;
const BIZ = `${site.url}/#localbusiness`;
const WEB = `${site.url}/#website`;
const strip = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const hours = site.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes }));
const postal = (street: string, postalCode?: string | null) => ({
  '@type': 'PostalAddress', streetAddress: street, addressLocality: 'تهران', addressRegion: 'تهران', ...(postalCode ? { postalCode } : {}), addressCountry: 'IR',
});

export const organization = () => ({
  '@type': 'Organization', '@id': ORG, name: site.name, alternateName: site.alternateName, url: site.url + '/',
  logo: { '@type': 'ImageObject', url: `${site.url}/logo.png` }, email: site.email, telephone: site.phoneIntl,
  address: postal(site.branches[0].street, site.branches[0].postalCode), sameAs: site.sameAs,
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: site.phoneIntl, email: site.email, areaServed: 'IR', availableLanguage: ['fa'], hoursAvailable: hours },
  parentOrganization: { '@type': 'Organization', '@id': site.parent.id, name: site.parent.name, alternateName: site.parent.alternateName, url: site.parent.url },
});

export const branch = (b: (typeof site.branches)[number]) => ({
  '@type': ['LocalBusiness', 'ElectronicsStore'], '@id': `${site.url}/#${b.id}`, name: b.fullName, url: abs(b.page),
  image: `${site.url}/logo.png`, telephone: site.phoneIntl, priceRange: '$$', address: postal(b.street, b.postalCode),
  geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng }, ...(b.maps.google ? { hasMap: b.maps.google } : {}),
  openingHoursSpecification: hours, parentOrganization: { '@id': ORG },
});

export const localBusiness = () => ({
  '@type': ['LocalBusiness', 'ElectronicsStore'], '@id': BIZ, name: site.name, url: site.url + '/', image: `${site.url}/logo.png`,
  telephone: site.phoneIntl, email: site.email, priceRange: '$$', address: postal(site.branches[0].street, site.branches[0].postalCode),
  geo: { '@type': 'GeoCoordinates', latitude: site.branches[0].lat, longitude: site.branches[0].lng }, hasMap: site.branches[0].maps.google,
  openingHoursSpecification: hours, areaServed: site.areaServed, department: site.branches.map(branch), parentOrganization: { '@id': ORG },
});

export const website = () => ({
  '@type': 'WebSite', '@id': WEB, name: site.name, alternateName: site.alternateName, url: site.url + '/', inLanguage: 'fa-IR', publisher: { '@id': ORG },
});

export const personLd = (id?: string | null) => {
  const p = person(id);
  if (!p) return undefined;
  return {
    '@type': 'Person', '@id': abs(p.path) + '#person', name: p.name, jobTitle: p.jobTitle, url: abs(p.path),
    ...(p.knowsAbout?.length ? { knowsAbout: p.knowsAbout } : {}), ...(p.image ? { image: abs(p.image.replace('-160.webp', '.webp')) } : {}), worksFor: { '@id': ORG },
  };
};

export const breadcrumb = (items: { name: string; href: string }[]) => items.length > 1 ? ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.href) })),
}) : undefined;

export const faqPage = (faq?: { q: string; a: string }[], path?: string) => faq?.length ? ({
  '@type': 'FAQPage', ...(path ? { '@id': abs(path) + '#faq' } : {}),
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })),
}) : undefined;

export function articleGraph(d: any) {
  const url = abs(d.path);
  return [
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: d.h1, inLanguage: 'fa-IR', isPartOf: { '@id': WEB },
      ...(d.reviewer ? { reviewedBy: { '@id': abs(person(d.reviewer)?.path ?? '/') + '#person' } } : {}),
      ...(d.lastReviewed ? { lastReviewed: d.lastReviewed } : {}) },
    { '@type': 'Article', '@id': url + '#article', headline: d.headline ?? d.h1, description: d.description ?? undefined,
      mainEntityOfPage: { '@id': url + '#webpage' }, datePublished: isoDate(d.pubDate), dateModified: isoDate(d.modDate ?? d.pubDate),
      inLanguage: 'fa-IR', ...(d.image?.src ? { image: abs(d.image.src) } : {}),
      author: personLd(d.author), publisher: { '@id': ORG } },
    personLd(d.author), d.reviewer && d.reviewer !== d.author ? personLd(d.reviewer) : undefined,
  ].filter(Boolean);
}

export function pageGraph(d: any) {
  const url = abs(d.path);
  return [
    { '@type': d.pageType ?? 'WebPage', '@id': url + '#webpage', url, name: d.h1, inLanguage: 'fa-IR', isPartOf: { '@id': WEB },
      ...(d.reviewer ? { reviewedBy: { '@id': abs(person(d.reviewer)?.path ?? '/') + '#person' } } : {}),
      ...(d.lastReviewed ? { lastReviewed: d.lastReviewed } : {}),
      ...(d.modDate ? { dateModified: isoDate(d.modDate) } : {}) },
    d.service?.name ? { '@type': 'Service', '@id': url + '#service', name: d.service.name, serviceType: d.service.serviceType ?? d.service.name,
      description: d.description ?? undefined, url, areaServed: d.service.areaServed ?? 'تهران', provider: { '@id': BIZ } } : undefined,
    d.reviewer ? personLd(d.reviewer) : undefined,
  ].filter(Boolean);
}

/** گراف نهایی یک صفحه: همیشه Organization و WebSite (کوچک)، و بقیه بسته به نوع. */
export function graph(parts: any[], opts: { business?: boolean } = {}) {
  const base: any[] = [organization(), website()];
  if (opts.business) base.push(localBusiness());
  return { '@context': 'https://schema.org', '@graph': [...base, ...parts.flat().filter(Boolean)] };
}
