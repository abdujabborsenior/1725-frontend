import type { MetadataRoute } from 'next';

import { routing } from '@/i18n/routing';
import { localizePath } from '@/i18n/locales';
import { SITE_URL } from '@/lib/seo';
import { fetchInitial } from '@/lib/server-api';

/**
 * `sitemap.xml` — BARCHA tillar, har URL uchun o'zaro `hreflang`
 * (`xhtml:link`) bilan. Google ko'p tilli saytda aynan shu juftlikni kutadi:
 * har til versiyasi mustaqil URL, lekin bir-birini ko'rsatadi.
 *
 * Bo'limlarga BO'LINGAN (`generateSitemaps`): bitta fayl 50 000 URL / 50 MB
 * chegarasidan oshmasligi kerak, ko'p tilli alternates bilan esa bu chegara
 * tez yaqinlashadi. Indeks (`/sitemap.xml`) — `app/sitemap-index.xml/route.ts`.
 *
 * Ma'lumot backend'dan (`GET /seo/sitemap`, 1 soat server keshi) — faqat
 * OMMAVIY kontent. Backend javob bermasa bo'lim bo'sh qaytadi (fail-open):
 * statik bo'lim baribir chiqadi va bot xato olmaydi.
 */
export const revalidate = 3600;

interface Entry {
  key: string;
  updatedAt: string;
}
interface SeoFeed {
  startups: Entry[];
  problems: Entry[];
  users: Entry[];
  clusters: Entry[];
}

/** 0 — statik sahifalar, 1 — startaplar, 2 — muammolar, 3 — profillar, 4 — bozor. */
export function generateSitemaps() {
  return [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
}

type ChangeFrequency = MetadataRoute.Sitemap[number]['changeFrequency'];

/**
 * Bitta ichki yo'l → HAR TIL uchun alohida `<url>` (uz, ru, en, ar, zh).
 *
 * Google ko'p tilli sitemap qoidasi: har til versiyasi O'Z `<loc>` i bilan
 * yoziladi va har birida to'liq alternates to'plami (o'zi ham) turadi.
 * Ilgari faqat o'zbekcha `<loc>` bor edi — ru/en/ar/zh sahifalari sitemap'da
 * mustaqil URL sifatida yo'q, faqat hreflang havolasi bo'lib turardi.
 *
 * ⚠️ Hajm: backend (`/seo/sitemap`) har tur uchun ≤ 10 000 yozuv beradi →
 * bo'limda ≤ 50 000 URL, ya'ni Google chegarasining AYNAN o'zi. Backend
 * `LIMIT` oshirilsa yoki til qo'shilsa, bo'limlarni bo'lish SHART.
 */
function entries(
  path: string,
  opts: { lastModified?: string; changeFrequency?: ChangeFrequency; priority?: number } = {},
): MetadataRoute.Sitemap {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = SITE_URL + localizePath(l, path);
  languages['x-default'] = SITE_URL + localizePath(routing.defaultLocale, path);
  return routing.locales.map((l) => ({
    url: languages[l],
    ...opts,
    alternates: { languages },
  }));
}

/**
 * Statik sahifalar. To'rtinchi ustun — sahifa kontentini beradigan feed
 * bo'limlari: `lastmod` ulardagi ENG YANGI o'zgarishdan olinadi.
 *
 * ⚠️ Ilgari `lastmod` har so'rovda "hozir" edi — Google buni yolg'on signal
 * deb biladi va saytning `lastmod` iga umuman ishonmay qo'yadi (detal
 * sahifalarining haqiqiy sanasi ham e'tiborsiz qoladi). Manbasi yo'q
 * sahifada `lastmod` ATAYLAB yo'q — taxminiy sanadan yo'qligi yaxshi.
 *
 * ⚠️ Faqat INDEKSLANADIGAN sahifalar. Metadata'sida `noindex` bor sahifa
 * (`/solutions` — shaxsiy "Yechimlarim", `/login`, `/register`) bu yerga
 * QO'SHILMAYDI: Search Console uni "Submitted URL marked noindex" xatosi
 * deb ko'rsatadi va sitemap'ga ishonch pasayadi.
 */
const STATIC: Array<[string, number, ChangeFrequency, Array<keyof SeoFeed>?]> = [
  ['/', 1, 'daily', ['startups', 'problems']],
  ['/startups', 0.9, 'daily', ['startups']],
  ['/problems', 0.9, 'daily', ['problems']],
  ['/leaderboard', 0.7, 'daily'],
  ['/market', 0.7, 'weekly', ['clusters']],
  ['/discover', 0.6, 'weekly'],
  ['/polls', 0.5, 'weekly'],
  ['/ai', 0.8, 'weekly'],
  // Huquqiy hujjatlar — kamdan-kam o'zgaradi, lekin indekslanishi kerak
  // (Google OAuth «consent screen» maxfiylik siyosati havolasini talab qiladi)
  ['/privacy', 0.3, 'yearly'],
  ['/terms', 0.3, 'yearly'],
];

/** Berilgan feed bo'limlaridagi eng kech `updatedAt` (ISO); topilmasa — `undefined`. */
function latestUpdate(feed: SeoFeed | null, keys: Array<keyof SeoFeed> | undefined): string | undefined {
  if (!feed || !keys) return undefined;
  let max = 0;
  for (const key of keys) {
    for (const item of feed[key] ?? []) {
      const t = Date.parse(item.updatedAt);
      if (t > max) max = t;
    }
  }
  return max > 0 ? new Date(max).toISOString() : undefined;
}

export default async function sitemap({ id }: { id: number }): Promise<MetadataRoute.Sitemap> {
  // Hamma bo'lim AYNI so'rov (1 soat Next data-keshi) — backend'ga qo'shimcha yuk yo'q
  const feed = await fetchInitial<SeoFeed>('/seo/sitemap', 3600);

  if (id === 0) {
    // Backend javob bermasa ham statik bo'lim chiqadi — faqat `lastmod` siz
    return STATIC.flatMap(([path, priority, changeFrequency, sources]) =>
      entries(path, { lastModified: latestUpdate(feed, sources), changeFrequency, priority }),
    );
  }

  if (!feed) return [];

  const map = (
    items: Entry[] | undefined,
    prefix: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  ) =>
    (items ?? []).flatMap((it) =>
      entries(`${prefix}/${encodeURIComponent(it.key)}`, {
        lastModified: it.updatedAt,
        changeFrequency,
        priority,
      }),
    );

  if (id === 1) return map(feed.startups, '/startups', 0.8, 'weekly');
  if (id === 2) return map(feed.problems, '/problems', 0.7, 'weekly');
  if (id === 3) return map(feed.users, '/u', 0.5, 'weekly');
  if (id === 4) return map(feed.clusters, '/market', 0.6, 'weekly');
  return [];
}
