'use client';

import { StartupDetailClient } from './startup-detail-client';

/**
 * Backend SSR paytida javob bermadi (`BackendUnavailableError`, `lib/server-api`).
 * Javob HTTP 5xx bo'ladi — Google uni vaqtinchalik xato deb biladi va sahifani
 * indeksdan chiqarmaydi. Mehmon esa hech narsa sezmaydi: detal client'i startapni
 * o'zi so'raydi (avvalgi fail-open). Lug'at `./layout.tsx` dagi Scope'dan.
 */
export default function StartupError() {
  return <StartupDetailClient initialStartup={null} />;
}
