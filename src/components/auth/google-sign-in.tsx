'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';

import { GoogleMark } from '@/components/brand/google-mark';
import { peekNext } from '@/components/auth/next-capture';
import { Spinner } from '@/components/icons';
import { API_URL } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface GoogleSignInProps {
  /** Tugma matni: kirish sahifasida "kirish", ro'yxatda "ro'yxatdan o'tish" */
  intent: 'login' | 'register';
}

/**
 * Oqimni boshlaydi — tugmadan ham, «parol o'rnatilmagan» kartasidan ham
 * AYNI yo'l (ikki joyda ikki xil manzil qurilib qolmasin).
 */
export function startGoogleOauth(locale: string): void {
  const url = new URL(`${API_URL}/auth/google/start`);
  // Til — matn va qaytish manzili uchun (brauzerning `Accept-Language` i
  // saytda tanlangan tilni bilmaydi).
  url.searchParams.set('lang', locale);
  // Maqsad sahifasi (mehmon CTA'si: «startap joylash» va h.k.) —
  // O'CHIRILMAYDI (`peekNext`), chunki oqim saytdan chiqib ketadi.
  const next = peekNext();
  if (next) url.searchParams.set('next', next);
  window.location.assign(url.toString());
}

/**
 * «Google orqali kirish» — tugma.
 *
 * ⚠️ Bu XHR emas, TOP-LEVEL navigatsiya: oqimni brauzerning o'zi boshlaydi,
 * chunki serverning `mm_goauth` cookie'si faqat shu yo'l bilan birinchi
 * tomon sifatida o'rnatiladi (va keyin Google'dan qaytgan callback'ga
 * yuboriladi). Shu sababli `fetch` bilan boshlab bo'lmaydi.
 *
 * Dizayn: OQ sirt + hairline, rang faqat rasmiy belgida (Apple/Google
 * «…orqali davom etish» tugmalari naqshi) — begona brend rangi bizning
 * asosiy CTA'mizdan ko'zni tortib ketmasin. Telegram tugmasi bilan AYNI
 * o'lcham va uslub: ikkalasi bir ustunda tursa qatorlanadi.
 */
export function GoogleSignIn({ intent }: GoogleSignInProps) {
  const t = useTranslations('googleAuth');
  const locale = useLocale();
  const [busy, setBusy] = useState(false);

  function go() {
    if (busy) return;
    setBusy(true);
    startGoogleOauth(locale);
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={busy}
      className={cn(
        'flex h-[50px] w-full items-center justify-center gap-2.5 rounded-ios-lg border border-slate-200 bg-white px-5',
        'text-body font-semibold text-brand-900',
        'transition-[background-color,border-color,box-shadow,transform] duration-150 ease-ios active:scale-[0.98]',
        'hover:border-accent-200 hover:bg-accent-50/60 hover:shadow-[0_10px_24px_-16px_rgba(0,113,227,0.5)]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-500/25',
        'disabled:cursor-default disabled:opacity-80',
      )}
    >
      {busy ? (
        <Spinner className="h-5 w-5 shrink-0" />
      ) : (
        <GoogleMark className="h-5 w-5 shrink-0" />
      )}
      {intent === 'register' ? t('buttonRegister') : t('button')}
    </button>
  );
}
