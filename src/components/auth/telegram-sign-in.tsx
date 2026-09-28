'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { Modal } from '@/components/ui/modal';
import { TelegramMark } from '@/components/brand/telegram-mark';
import { TelegramAuthFlow } from '@/components/auth/telegram-auth-flow';
import { consumeNext } from '@/components/auth/next-capture';
import { navigateAfterAuthChange } from '@/lib/auth-navigation';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';
import type { TelegramAuthenticated } from '@/types';

interface TelegramSignInProps {
  /** Tugma matni: kirish sahifasida "kirish", ro'yxatda "ro'yxatdan o'tish" */
  intent: 'login' | 'register';
}

/**
 * "Telegram orqali kirish" — tugma + iOS sheet.
 *
 * Dizayn: tugma OQ sirt + hairline, rang faqat rasmiy belgida (Apple/Google
 * "…orqali davom etish" tugmalari naqshi) — begona brend ko'ki bizning
 * asosiy CTA'mizdan ("Kirish") ko'zni tortib ketmasin.
 *
 * Muvaffaqiyatli kirishdan keyin navigatsiya TO'LIQ yuklash bilan
 * (`navigateAfterAuthChange`) — mehmon davridagi Router Cache redirect'lari
 * qolib ketmasin (2026-08-31 darsi).
 */
export function TelegramSignIn({ intent }: TelegramSignInProps) {
  const t = useTranslations('telegramAuth');
  const setAuth = useAuthStore((s) => s.setAuth);
  const [open, setOpen] = useState(false);

  function onAuthenticated(res: TelegramAuthenticated) {
    setAuth(res.accessToken, res.refreshToken, res.user);
    toast.success(
      res.isNewUser ? res.message : t('welcome', { name: res.user.fullName }),
    );
    navigateAfterAuthChange(consumeNext() ?? '/problems');
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex h-[50px] w-full items-center justify-center gap-2.5 rounded-ios-lg border border-slate-200 bg-white px-5',
          'text-body font-semibold text-brand-900',
          'transition-[background-color,border-color,box-shadow,transform] duration-150 ease-ios active:scale-[0.98]',
          'hover:border-accent-200 hover:bg-accent-50/60 hover:shadow-[0_10px_24px_-16px_rgba(34,158,217,0.55)]',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-500/25',
        )}
      >
        <TelegramMark className="h-6 w-6 shrink-0" />
        {intent === 'register' ? t('buttonRegister') : t('button')}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        className="max-w-md"
        closeButton
        ariaLabel={t('title')}
      >
        {/* Faqat ochiq bo'lganda — seans tugma bosilgandagina yaratiladi */}
        {open && <TelegramAuthFlow mode="login" onAuthenticated={onAuthenticated} />}
      </Modal>
    </>
  );
}

/** "yoki" ajratkichi — ikki kirish usuli orasida (hairline + yorliq). */
export function AuthMethodDivider() {
  const t = useTranslations('telegramAuth');
  return (
    <div className="my-6 flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-slate-900/10" />
      <span className="text-footnote text-slate-500">{t('or')}</span>
      <span className="h-px flex-1 bg-slate-900/10" />
    </div>
  );
}
