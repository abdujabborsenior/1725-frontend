import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';
import { GoogleReturnClient } from './google-return-client';

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: AppLocale };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'googleAuth' });
  return pageMetadata({
    locale,
    path: '/google',
    title: t('returnTitle'),
    description: t('returnSubtitle'),
    noindex: true,
  });
}

/**
 * Google oqimidan QAYTISH sahifasi (`/google?t=<chek>`).
 *
 * Bu sahifa bir martalik: server tomonida hech narsa hal qilinmaydi
 * (chek `POST /auth/google/exchange` bilan almashtiriladi), shuning uchun
 * statik qoladi va indeksdan chiqarilgan.
 */
export default function GoogleReturnPage({
  params: { locale },
}: {
  params: { locale: AppLocale };
}) {
  setRequestLocale(locale);
  return <GoogleReturnClient />;
}
