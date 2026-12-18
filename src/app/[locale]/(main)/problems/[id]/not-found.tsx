import { Scope } from '@/i18n/scope';
import { ProblemDetailClient } from './problem-detail-client';

/**
 * Backend 404 bergan muammo: javob HTTP 404 (200 + "topilmadi" matni
 * Google'da "Soft 404" bo'lardi), lekin ko'rinish — o'sha detal client'i.
 *
 * Sabab: SSR so'rovi TOKENSIZ. Ochiq bo'lmagan (`OPEN` emas) muammoni backend
 * mehmonga 404 deb qaytaradi, egasi, superadmin va biriktirilgan analizator
 * esa uni o'z tokeni bilan ko'radi. Client qayta so'raydi: ruxsat bo'lsa —
 * muammo, bo'lmasa — avvalgi "topilmadi" holati.
 */
export default function ProblemNotFound() {
  return (
    <Scope name="problemDetail">
      <ProblemDetailClient initialProblem={null} />
    </Scope>
  );
}
