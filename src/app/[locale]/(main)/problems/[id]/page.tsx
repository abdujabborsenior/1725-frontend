import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Problem } from '@/types';
import type { AppLocale } from '@/i18n/routing';
import { assertAvailable, fetchEntity } from '@/lib/server-api';
import { breadcrumbJsonLd, pageMetadata, problemJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/json-ld';
import { ProblemDetailClient } from './problem-detail-client';

type Params = { locale: AppLocale; id: string };

/**
 * Metadata va sahifa AYNI so'rovni chaqiradi. So'rov o'z `signal`i (timeout)
 * bilan ketgani uchun Next fetch'ni birlashtirmaydi — so'rov doirasida React
 * `cache` bilan eslab qolinadi.
 */
const loadProblem = cache((id: string) =>
  fetchEntity<Problem>(`/problems/${encodeURIComponent(id)}`),
);

export async function generateMetadata({
  params: { locale, id },
}: {
  params: Params;
}): Promise<Metadata> {
  // `fetchEntity` tilni `getLocale()` dan oladi — statik render saqlanishi
  // uchun (sarlavhalarga murojaat bo'lmasin) til shu yerda ham o'rnatiladi.
  setRequestLocale(locale);
  const path = `/problems/${id}`;
  const result = await loadProblem(id);

  if (result.status !== 'ok') {
    const t = await getTranslations({ locale, namespace: 'meta.problems' });
    // Backend band — sahifa 5xx qaytaradi (`assertAvailable`). Bu yerda `noindex`
    // va "topilmadi" BERILMAYDI: ular mavjud muammoni indeksdan chiqarardi.
    if (result.status === 'unavailable') {
      return pageMetadata({
        locale,
        path,
        title: t('list.title'),
        description: t('list.description'),
      });
    }
    return pageMetadata({
      locale,
      path,
      title: t('detail.notFoundTitle'),
      description: t('detail.notFoundDescription'),
      noindex: true,
    });
  }
  const problem = result.data;

  return pageMetadata({
    locale,
    path,
    title: problem.title,
    description: problem.description,
    // Ulashish kartasi uchun muammoning o'z rasmi (faqat absolyut URL)
    image: problem.imageUrls.find((u) => /^https?:\/\//i.test(u)) ?? null,
    type: 'article',
  });
}

/** SSR: muammo matni HTML bilan keladi (LCP/CLS) — client flaglarni yangilaydi. */
export const revalidate = 30;

export default async function ProblemDetailPage({
  params: { locale, id },
}: {
  params: Params;
}) {
  setRequestLocale(locale);
  const result = await loadProblem(id);
  // Backend band → 5xx (`./error.tsx` mehmonga sahifani client'da baribir chizadi)
  assertAvailable(result, `/problems/${id}`);
  // Backend aniq "yo'q" dedi → HTTP 404 (`./not-found.tsx` — yopiq muammoni
  // egasi baribir ko'radi, sababi o'sha faylda)
  if (result.status === 'missing') notFound();
  const initialProblem = result.data;
  // Strukturali ma'lumot — faqat SSR'da kontent kelgan bo'lsa (bo'sh/yolg'on
  // markup Google'da "spammy" deb baholanadi)
  const t = await getTranslations({ locale, namespace: 'nav.links' });
  // Bo'lim lug'ati (`problemDetail`) `./layout.tsx` dagi Scope'dan keladi
  return (
    <>
      {initialProblem && (
        <JsonLd
          data={[
            problemJsonLd(locale, {
              id: initialProblem.id,
              title: initialProblem.title,
              description: initialProblem.description,
              createdAt: initialProblem.createdAt,
              updatedAt: initialProblem.updatedAt,
              likeCount: initialProblem.likeCount,
              viewCount: initialProblem.viewCount,
              imageUrls: initialProblem.imageUrls,
              author: initialProblem.submittedBy
                ? {
                    fullName: initialProblem.submittedBy.fullName,
                    username: initialProblem.submittedBy.username ?? null,
                  }
                : null,
              solutionCount: initialProblem.solutions?.length ?? 0,
            }),
            breadcrumbJsonLd(locale, [
              { name: t('problems'), path: '/problems' },
              { name: initialProblem.title, path: `/problems/${initialProblem.id}` },
            ]),
          ]}
        />
      )}
      <ProblemDetailClient initialProblem={initialProblem} />
    </>
  );
}
