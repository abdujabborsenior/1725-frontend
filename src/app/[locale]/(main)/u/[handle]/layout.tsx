import { Scope } from '@/i18n/scope';

/**
 * Bo'lim lug'ati sahifa emas, SEGMENT darajasida: `error.tsx` (client) sahifadan
 * TASHQARIDA chiziladi va busiz `publicProfile` matnlarini ko'rmasdi.
 * `page.tsx` ham shu yerdan oladi.
 */
export default function PublicProfileLayout({ children }: { children: React.ReactNode }) {
  return <Scope name="publicProfile">{children}</Scope>;
}
