import { Scope } from '@/i18n/scope';

/**
 * Bo'lim lug'ati sahifa emas, SEGMENT darajasida: `error.tsx` (client) sahifadan
 * TASHQARIDA chiziladi va busiz `problemDetail` matnlarini ko'rmasdi.
 * `page.tsx` va `not-found.tsx` ham shu yerdan oladi.
 */
export default function ProblemDetailLayout({ children }: { children: React.ReactNode }) {
  return <Scope name="problemDetail">{children}</Scope>;
}
