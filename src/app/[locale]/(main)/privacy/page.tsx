import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { LegalDocument } from '@/components/legal/legal-document';
import type { AppLocale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: AppLocale };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta.legal.privacy' });
  return pageMetadata({
    locale,
    path: '/privacy',
    title: t('title'),
    description: t('description'),
  });
}

/**
 * Huquqiy hujjat — to'liq STATIK (ma'lumot faqat lug'atdan keladi, backend
 * so'rovi yo'q): besh til uchun build paytida bir marta chiziladi.
 *
 * ⚠️ Bu sahifa Google OAuth «consent screen» ida ham ko'rsatiladi —
 * Google ilovani «In production» ga o'tkazish uchun maxfiylik siyosati
 * havolasini talab qiladi. Shuning uchun u DOIM ommaviy va indekslanadi
 * (robots.txt dagi yopiq ro'yxatga QO'SHILMAYDI).
 */
export default function LegalPage({ params: { locale } }: { params: { locale: AppLocale } }) {
  setRequestLocale(locale);
  return <LegalDocument locale={locale} doc="privacy" />;
}
