import { getLocale } from 'next-intl/server';
import { API_URL } from './constants';

/**
 * Server component'lardan backend'ga boshlang'ich (SSR) ma'lumot so'rovi.
 * Maqsad: LCP kontenti (ro'yxat kartalari) HTML'da kelsin — client fetch'ни
 * kutmasin (mobilda 2–10 s tejaydi).
 *
 * Xavfsizlik / yuk siyosati:
 *  - `next.revalidate` — natija Next data-keshida saqlanadi: backend'ga har
 *    instansiya uchun ~30 s da bitta so'rov (100k trafikda ham yuk nol).
 *    Kesh kaliti `Accept-Language` sarlavhasini ham o'z ichiga oladi — har
 *    til o'z nusxasi bilan (kategoriya nomlari va h.k. aralashmaydi).
 *  - Timeout 3 s + har qanday xatoda `null` — backend yotsa ham sahifa
 *    bugungidek client-fetch rejimida ishlayveradi (fail-open).
 *  - Faqat PUBLIC endpointlar uchun (token yuborilmaydi); shaxsiylashtirilgan
 *    maydonlar (likedByMe...) client'da background refetch bilan yangilanadi.
 */
export async function fetchInitial<T>(
  path: string,
  revalidate = 30,
): Promise<T | null> {
  const result = await fetchEntity<T>(path, revalidate);
  return result.status === 'ok' ? result.data : null;
}

/**
 * Detal sahifasi uchun natija: "topildi", "YO'Q" va "backend javob bermadi"
 * — uchtasi ALOHIDA. `fetchInitial` oxirgi ikkisini bitta `null` ga
 * qo'shib yuboradi, sahifa esa ularni farqlashi shart:
 *  · `missing` — backend aniq aytdi (404/410; yaroqsiz id — 400): sahifa
 *    HAQIQIY 404 qaytaradi. 200 + "topilmadi" matni Google'da "Soft 404".
 *  · `unavailable` — timeout, tarmoq, 5xx, 429: VAQTINCHALIK holat. Detal
 *    sahifasi `assertAvailable` bilan 5xx qaytaradi (pastda). Buni 404 yoki
 *    `noindex` qilish backend bir lahza band bo'lganda MAVJUD sahifani Google
 *    indeksidan chiqarib yuborardi.
 */
export type EntityResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'missing' }
  | { status: 'unavailable' };

const MISSING_STATUSES = new Set([400, 404, 410]);
/** Bir lahzalik bandlik — bir marta, qisqa pauzadan keyin qayta so'raladi. */
const RETRY_STATUSES = new Set([429, 502, 503, 504]);
const RETRY_DELAY_MS = 300;

export async function fetchEntity<T>(
  path: string,
  revalidate = 30,
): Promise<EntityResult<T>> {
  try {
    const locale = await getLocale();
    const request = () =>
      fetch(`${API_URL}${path}`, {
        next: { revalidate },
        headers: { 'Accept-Language': locale },
        signal: AbortSignal.timeout(3000),
      });
    let res = await request();
    if (RETRY_STATUSES.has(res.status)) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      res = await request();
    }
    if (MISSING_STATUSES.has(res.status)) return { status: 'missing' };
    if (!res.ok) return { status: 'unavailable' };
    const json = (await res.json()) as { data?: T };
    return json?.data != null ? { status: 'ok', data: json.data } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Backend SSR paytida javob bermadi. Detal sahifasi buni TASHLAYDI → javob
 * HTTP 5xx: Google uni "vaqtinchalik xato" deb biladi, keyinroq qayta keladi va
 * sahifani indeksdan CHIQARMAYDI. Mehmon esa sahifani baribir ko'radi —
 * segmentning `error.tsx` i detal client'ini chizadi va u ma'lumotni o'zi
 * so'raydi (avvalgi fail-open).
 *
 * Tarix (18-dekabr, 2026, prod'da o'lchandi): bu holat 200 + "topilmadi" +
 * `noindex` berardi — 85 ta parallel startap sahifasidan 18 tasi shunday
 * chiqqan (backend SSR'ning umumiy IP'sini 429 bilan cheklagan edi).
 */
export class BackendUnavailableError extends Error {
  constructor(path: string) {
    super(`Backend vaqtincha javob bermadi: ${path}`);
    this.name = 'BackendUnavailableError';
  }
}

export function assertAvailable<T>(
  result: EntityResult<T>,
  path: string,
): asserts result is Exclude<EntityResult<T>, { status: 'unavailable' }> {
  if (result.status === 'unavailable') throw new BackendUnavailableError(path);
}
