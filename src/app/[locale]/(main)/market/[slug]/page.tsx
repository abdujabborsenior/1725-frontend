import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import type { AppLocale } from '@/i18n/routing';
import type { MarketClusterDetail } from '@/types';
import { fetchEntity } from '@/lib/server-api';
import { pageMetadata } from '@/lib/seo';
import { ClusterClient } from './cluster-client';
import { Scope } from '@/i18n/scope';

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
  const cluster = result.status === 'ok' ? result.data : null;
  if (!cluster) {
    return pageMetadata({
      locale,
      path,
      title: t('cluster.notFoundTitle'),
      description: t('cluster.notFoundDescription'),
      noindex: true,
    });
  }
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
  /*
   * Faqat backend aniq "yo'q" desa — haqiqiy 404 (klaster ommaviy, tokenga
   * bog'liq ko'rinish yo'q). Backend javob bermasa (`unavailable`) sahifa
   * avvalgidek ochiladi va client o'zi qayta so'raydi (fail-open).
   */
  if (result.status === 'missing') notFound();
  const initial = result.status === 'ok' ? result.data : null;
  return (
    <Scope name="market">
      <ClusterClient slug={slug} initial={initial} />
    </Scope>
  );
}
