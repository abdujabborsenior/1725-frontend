import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import type { AppLocale } from '@/i18n/routing';
import type { MarketClusterDetail } from '@/types';
import { assertAvailable, fetchEntity } from '@/lib/server-api';
import { pageMetadata } from '@/lib/seo';
import { ClusterClient } from './cluster-client';

export const revalidate = 600;

type Params = { locale: AppLocale; slug: string };

/** Metadata va sahifa — bitta so'rov (React `cache`, so'rov doirasida). */
const loadCluster = cache((slug: string) =>
  fetchEntity<MarketClusterDetail>(`/market/clusters/${encodeURIComponent(slug)}`, 600),
);

export async function generateMetadata({
  params: { locale, slug },
}: {
  params: Params;
}): Promise<Metadata> {
  // `fetchInitial` tilni `getLocale()` dan oladi — metadata sahifadan oldin
  // hisoblanishi mumkin, shuning uchun til shu yerda ham o'rnatiladi
  // (aks holda so'rov sarlavhasi o'qilib, statik render buzilardi).
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'meta.market' });
  const path = `/market/${slug}`;
  const result = await loadCluster(slug);
  // Backend band — sahifa 5xx qaytaradi (`assertAvailable`). Bu yerda `noindex`
  // va "topilmadi" BERILMAYDI: ular mavjud klasterni indeksdan chiqarardi.
  if (result.status === 'unavailable') {
    return pageMetadata({
      locale,
      path,
      title: t('list.title'),
      description: t('list.description'),
    });
  }
  if (result.status === 'missing') {
    return pageMetadata({
      locale,
      path,
      title: t('cluster.notFoundTitle'),
      description: t('cluster.notFoundDescription'),
      noindex: true,
    });
  }
  const cluster = result.data;
  return pageMetadata({
    locale,
    path,
    title: t('cluster.title', { name: cluster.label }),
    description: cluster.summary || t('cluster.description', { name: cluster.label }),
    type: 'article',
  });
}

export default async function ClusterPage({
  params: { locale, slug },
}: {
  params: Params;
}) {
  setRequestLocale(locale);
  const result = await loadCluster(slug);
  // Backend band → 5xx (`./error.tsx` mehmonga sahifani client'da baribir chizadi)
  assertAvailable(result, `/market/${slug}`);
  // Backend aniq "yo'q" dedi → haqiqiy 404 (klaster ommaviy, tokenga bog'liq
  // ko'rinish yo'q)
  if (result.status === 'missing') notFound();
  // Bo'lim lug'ati (`market`) `./layout.tsx` dagi Scope'dan keladi
  return <ClusterClient slug={slug} initial={result.data} />;
}
