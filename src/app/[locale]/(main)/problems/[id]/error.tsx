'use client';

import { ProblemDetailClient } from './problem-detail-client';

/**
 * Backend SSR paytida javob bermadi (`BackendUnavailableError`, `lib/server-api`).
 * Javob HTTP 5xx bo'ladi — Google uni vaqtinchalik xato deb biladi va sahifani
 * indeksdan chiqarmaydi. Mehmon esa hech narsa sezmaydi: detal client'i
 * ma'lumotni o'zi so'raydi (avvalgi fail-open). Lug'at `./layout.tsx` dagi Scope'dan.
 */
export default function ProblemError() {
  return <ProblemDetailClient initialProblem={null} />;
}
