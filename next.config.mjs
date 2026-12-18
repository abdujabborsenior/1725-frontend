import createNextIntlPlugin from 'next-intl/plugin';

/**
 * Tillar (uz/ru/en) — `next-intl`.
 *  · `precompile` — ICU xabarlar BUILD vaqtida kompilyatsiya qilinadi: brauzerga
 *    ICU parser (~10 KB) yuborilmaydi, formatlash esa oddiy massiv yurishi.
 *  · `createMessagesDeclaration` — `messages/uz.json` dan qat'iy tiplar: kalit
 *    xatosi yoki yetishmayotgan `{param}` — `tsc`/build xatosi (runtime emas).
 */
const withNextIntl = createNextIntlPlugin({
  requestConfig: './src/i18n/request.ts',
  experimental: {
    createMessagesDeclaration: './messages/uz.json',
    messages: {
      path: './messages',
      format: 'json',
      locales: 'infer',
      precompile: true,
    },
  },
});

/**
 * Butun sayt uchun xavfsizlik javob-sarlavhalari. Funksiyani buzmaydigan,
 * standart himoya to'plami:
 *  - X-Frame-Options + CSP frame-ancestors — clickjacking (iframe'ga solishning oldi).
 *  - X-Content-Type-Options nosniff — brauzer content-type'ni "taxmin" qilmasin
 *    (polyglot/soxta rasm skript sifatida bajarilmaydi).
 *  - Referrer-Policy — boshqa saytga to'liq URL (token bo'lishi mumkin) sizmasin.
 *  - Permissions-Policy — geolokatsiya o'chiq; kamera va mikrofon faqat o'zi
 *    (chat ovozli/video xabar va rasm olish uchun) ruxsat.
 *  - HSTS — HTTPS majburiy (brauzer faqat HTTPS'da qo'llaydi; http'da e'tiborsiz).
 *  - object-src 'none' / base-uri 'self' — plagin va base-teg in'yeksiyasini to'sadi.
 */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), geolocation=(), browsing-topics=(), microphone=(self)',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains',
  },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Docker deploy uchun minimal, mustaqil server chiqishi (.next/standalone).
  // Eslatma: lokal `npm run start` odatdagidek ishlayveradi (dev oqimiga ta'sir yo'q).
  output: 'standalone',
  // Server texnologiyasini oshkor qilmaymiz (X-Powered-By: Next.js olib tashlanadi).
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  /**
   * Sitemap INDEKSI ommaviy `/sitemap.xml` manzilida, lekin fayl
   * `app/sitemap-index.xml/route.ts` da. Sabab: `app/sitemap.ts`
   * (`generateSitemaps`) Next 14 DEV rejimida `/sitemap.xml/[[...]]`
   * marshrutini yaratadi va `app/sitemap.xml/route.ts` bilan to'qnashib
   * `next dev` ni ishga tushirmay qo'yardi. `beforeFiles` — fayl
   * marshrutlaridan OLDIN qo'llanadi, ya'ni dev va prod'da bir xil ishlaydi.
   */
  async rewrites() {
    return {
      beforeFiles: [{ source: '/sitemap.xml', destination: '/sitemap-index.xml' }],
    };
  },
  /**
   * Ro'yxatdan o'tish turi (maktab / universitet) vaqtincha o'chiq — hamma
   * `/register` ga (joriy tilda) yo'naltiriladi. Ilgari bu sahifa ichidagi
   * `redirect()` bilan qilingan edi: statik prerender qilingan sahifa 307 ni
   * `Location` sarlavhasiz qaytarardi (yo'naltirish faqat brauzer JS'ida
   * ishlardi, Google uchun "Redirect error"). Config redirect sahifa
   * chizilishidan OLDIN ishlaydi va har doim `Location` beradi.
   * ⚠️ Tur tanlash qaytarilsa — sahifalar bilan birga shu blokni ham olib
   * tashlang, aks holda redirect ularni yopib turadi.
   * Tillar ro'yxati — `src/i18n/routing.ts` (uz prefikssiz).
   */
  async redirects() {
    return [
      {
        source: '/register/:type(school|university)',
        destination: '/register',
        permanent: false,
      },
      {
        source: '/:locale(ru|en|ar|zh)/register/:type(school|university)',
        destination: '/:locale/register',
        permanent: false,
      },
    ];
  },
  // iOS ikonka to'plami — barrel importni to'g'ridan-to'g'ri faylga aylantiradi
  // (`import { Bell } from '@/components/icons'` → `.../icons/bell`), shunda
  // bundle'ga faqat ishlatilgan ikonkalar tushadi.
  modularizeImports: {
    '@/components/icons': {
      transform: '@/components/icons/{{ member }}',
      skipDefaultConversion: true,
    },
  },
  // Production'da console.* (error/warn'dan tashqari) olib tashlanadi.
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },
  images: {
    // Zamonaviy formatlar — kichikroq hajm, tezroq yuklash.
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60,
    remotePatterns: [
      // Bunny.net Pull Zone (CDN) — yuklangan barcha rasmlar shu yerdan.
      { protocol: 'https', hostname: '**.b-cdn.net' },
      // Lokal disk fallback (dev) — backend static.
      { protocol: 'http', hostname: 'localhost' },
      // Prod backend (lokal driver ishlatilsa) — domeningizni qo'shing:
      // { protocol: 'https', hostname: 'api.mymarkaz.uz' },
    ],
  },
};

export default withNextIntl(nextConfig);
