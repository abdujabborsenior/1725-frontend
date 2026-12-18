import { QueryClient, isServer } from '@tanstack/react-query';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * React Query klienti — SERVERDA har render uchun YANGI, brauzerda YAGONA.
 *
 * ⚠️ Modul darajasidagi `new QueryClient()` ga QAYTARMANG (18-dekabr, 2026).
 * Serverda modul bitta Node jarayonida BARCHA so'rovlar uchun umumiy, TanStack
 * esa serverda `gcTime: Infinity` qo'llaydi. Natija prod'da o'lchandi:
 *  · kalit (`['startup', slug]`, `['home-suggestions']`...) birinchi SSR'da
 *    keshga tushgach, keyingi so'rovlarda `initialData` E'TIBORSIZ qolardi —
 *    server HTML'i ESKI ma'lumotni chizardi (vega: HTML "27 ko'rishlar",
 *    o'sha javobning RSC payload'ida 28). Google shu eski HTML'ni ko'rardi;
 *  · brauzer esa yangi ma'lumotni chizib, hidratsiya YIQILARDI (React #425 /
 *    #418 / #423) — butun sahifa klientda qayta chizilardi;
 *  · kesh jarayon qayta ishga tushguncha cheksiz o'sardi (xotira oqishi).
 * Yangi ishga tushgan serverda birinchi so'rov to'g'ri chiqqani uchun bu
 * lokal tekshiruvda KO'RINMAYDI — bitta sahifani ikki marta oching.
 */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  return (browserQueryClient ??= makeQueryClient());
}
