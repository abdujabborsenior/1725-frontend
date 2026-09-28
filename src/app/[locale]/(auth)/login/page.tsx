import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/seo';
import { fetchInitial } from '@/lib/server-api';
import type { TelegramAuthConfig } from '@/types';
import { LoginClient } from './login-client';

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: AppLocale };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta.auth.login' });
  return pageMetadata({
    locale,
    path: '/login',
    title: t('title'),
    description: t('description'),
    noindex: true,
  });
}

/*
 * "Telegram orqali kirish" yoqilganmi — SERVERDA (ISR 60s): tugma HTML bilan
 * birga keladi (keyin "sakrab" chiqmaydi, CLS 0) va mijozdan qo'shimcha
 * so'rov ketmaydi. Bot o'chiq yoki API javob bermasa — tugma yo'q (fail-safe).
 */
export const revalidate = 60;

export default async function LoginPage({ params: { locale } }: { params: { locale: AppLocale } }) {
  setRequestLocale(locale);
  const telegram = await fetchInitial<TelegramAuthConfig>('/auth/telegram/config', 60);
  return <LoginClient telegramEnabled={!!telegram?.enabled} />;
}
