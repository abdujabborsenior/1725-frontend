import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { preload } from 'react-dom';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { PublicProfile } from '@/types';
import type { AppLocale } from '@/i18n/routing';
import { assertAvailable, fetchEntity } from '@/lib/server-api';
import { pageMetadata, profileJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/json-ld';
import { ProfileClient } from './profile-client';

/** SSR: ochiq profil HTML bilan keladi (LCP/CLS) — follow holatini client yangilaydi. */
export const revalidate = 30;

type Params = { locale: AppLocale; handle: string };

/**
 * Sahifa va metadata BIR XIL so'rovni chaqiradi. So'rov o'z `signal`i
 * (timeout) bilan ketgani uchun Next fetch'ni birlashtirmaydi — so'rov
 * doirasida React `cache` bilan eslab qolinadi.
 */
const loadProfile = cache((handle: string) =>
  fetchEntity<PublicProfile>(`/users/profile/${encodeURIComponent(handle)}`),
);

export async function generateMetadata({
  params: { locale, handle },
}: {
  params: Params;
}): Promise<Metadata> {
  // `fetchInitial` tilni `getLocale()` dan oladi — metadata sahifadan OLDIN
  // hisoblanishi mumkin, shuning uchun til shu yerda ham o'rnatiladi (aks
  // holda u `headers()` ga tushib, ISR sahifani dinamikka aylantirardi).
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'meta.user' });
  const result = await loadProfile(handle);
  const path = `/u/${handle}`;

  // Backend band — sahifa 5xx qaytaradi (`assertAvailable`). Bu yerda `noindex`
  // va "topilmadi" BERILMAYDI: ular mavjud profilni indeksdan chiqarardi.
  if (result.status === 'unavailable') {
    const td = await getTranslations({ locale, namespace: 'meta.discover' });
    return pageMetadata({ locale, path, title: td('title'), description: td('description') });
  }
  if (result.status === 'missing') {
    return pageMetadata({
      locale,
      path,
      title: t('notFoundTitle'),
      description: t('notFoundDescription'),
      noindex: true,
    });
  }
  const profile = result.data;

  const title = profile.username
    ? `${profile.fullName} (@${profile.username})`
    : profile.fullName;
  // Tavsif — odamning o'z so'zlari (sarlavha + bio); bo'lmasa platforma matni
  const about = [profile.headline?.trim().replace(/[\s.]+$/, ''), profile.bio?.trim()]
    .filter(Boolean)
    .join('. ');
  const description = about
    ? t('descriptionAbout', { name: profile.fullName, about })
    : t('description', { name: profile.fullName });

  return pageMetadata({
    locale,
    path,
    title,
    description,
    image: profile.avatarUrl ?? profile.coverUrl,
    type: 'profile',
  });
}

export default async function PublicProfilePage({
  params: { locale, handle },
}: {
  params: Params;
}) {
  setRequestLocale(locale);
  const result = await loadProfile(handle);
  // Backend band → 5xx (`./error.tsx` mehmonga sahifani client'da baribir chizadi)
  assertAvailable(result, `/u/${handle}`);
  // Profil faqat faol foydalanuvchida bor (backend tokendan qat'i nazar 404
  // beradi) — haqiqiy 404, "Soft 404" emas
  if (result.status === 'missing') notFound();
  const initialProfile = result.data;
  if (initialProfile.coverUrl) {
    preload(initialProfile.coverUrl, { as: 'image', fetchPriority: 'high' });
  }
  // Bo'lim lug'ati (`publicProfile`) `./layout.tsx` dagi Scope'dan keladi
  return (
    <>
      {initialProfile.username && (
        <JsonLd
          data={profileJsonLd(locale, {
            username: initialProfile.username,
            fullName: initialProfile.fullName,
            headline: initialProfile.headline,
            bio: initialProfile.bio,
            avatarUrl: initialProfile.avatarUrl,
            createdAt: initialProfile.createdAt,
            followerCount: initialProfile.followerCount,
          })}
        />
      )}
      <ProfileClient initialProfile={initialProfile} />
    </>
  );
}
