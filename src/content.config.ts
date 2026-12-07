import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** فرانت‌متر همان چیزی است که scripts/extract-old-site.mjs از سایت قبلی بیرون کشید.
 *  `path` مرجع آدرس است؛ تغییرش یعنی تغییر آدرس و check:urls انتشار را متوقف می‌کند. */
const image = z.object({ src: z.string(), alt: z.string().default(''), width: z.number().nullable().optional(), height: z.number().nullable().optional() });
const crumb = z.object({ name: z.string(), href: z.string() });
const faq = z.object({ q: z.string(), a: z.string() });

const common = {
  title: z.string(),
  description: z.string().nullable().default(''),
  h1: z.string(),
  path: z.string().regex(/^\/.*\/$|^\/$/),
  robots: z.string().default('index, follow'),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  image: image.optional(),
  pubDate: z.string().optional(),
  modDate: z.string().optional(),
  lastmod: z.string().nullable().optional(),
  reviewer: z.string().nullable().optional(),
  lastReviewed: z.string().optional(),
  breadcrumb: z.array(crumb).default([]),
  faq: z.array(faq).optional(),
};

export const collections = {
  articles: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/articles' }),
    schema: z.object({
      ...common,
      headline: z.string().optional(),
      author: z.string(),
      categories: z.array(z.string()).default([]),
      readingTime: z.number().nullable().optional(),
      excerpt: z.string().nullable().optional(),
    }),
  }),
  pages: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/pages' }),
    schema: z.object({
      ...common,
      pageType: z.string().default('WebPage'),
      badges: z.array(z.string()).optional(),
      service: z.object({ name: z.string(), serviceType: z.string().optional(), areaServed: z.any().optional() }).optional(),
    }),
  }),
};
