'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { GoogleMark } from '@/components/brand/google-mark';
import { getErrorMessage, googleAuthApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import type { User } from '@/types';

/**
 * Sozlamalar → Google: hisobga Google'ni ulash yoki uzish.
 *
 * Ulangach foydalanuvchi saytga PAROLSIZ — bir bosishda kiradi. Uzish faqat
 * BOSHQA kirish usuli (parol yoki Telegram) qolsa mumkin — aks holda hisob
 * egasiz qolardi (server ham rad etadi; bu yerda tugma umuman ko'rsatilmaydi).
 *
 * ⚠️ Ulash XHR bilan boshlanmaydi: brauzer TOP-LEVEL `startUrl` ga o'tadi,
 * chunki `mm_goauth` cookie'si faqat shunday o'rnatiladi (`google-sign-in`
 * izohiga qarang). Autentifikatsiya esa bir martalik niyat tokeni bilan
 * uzatiladi — top-level navigatsiya `Authorization` sarlavhasini olib
 * yurmaydi.
 */
export function GoogleConnection({ me }: { me: User }) {
  const t = useTranslations('googleAuth.settings');
  const qc = useQueryClient();
  const { user, setUser } = useAuthStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const linked = !!me.googleLinkedAt;
  // Boshqa usul bormi: parol (email+parol) yoki Telegram.
  const onlyMethod = linked && !me.hasPassword && !me.telegramLinkedAt;

  function patchMe(patch: Partial<User>) {
    qc.setQueryData<User>(['me'], (old) => (old ? { ...old, ...patch } : old));
    if (user) setUser({ ...user, ...patch });
  }

  async function connect() {
    setBusy(true);
    try {
      const { startUrl } = await googleAuthApi.linkStart('/settings');
      window.location.assign(startUrl);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  }

  async function unlink() {
    setBusy(true);
    try {
      const res = await googleAuthApi.unlink();
      patchMe({ googleEmail: null, googleLinkedAt: null });
      setConfirmOpen(false);
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-ios-2xl bg-white p-5 sm:p-6">
      <div className="flex items-center gap-3.5">
        <GoogleMark className="h-9 w-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-brand-900">Google</p>
          <p className="truncate text-footnote text-slate-500">
            {linked ? (
              me.googleEmail ? (
                <span translate="no">{me.googleEmail}</span>
              ) : (
                t('linked')
              )
            ) : (
              t('notLinked')
            )}
          </p>
        </div>
        {!linked && (
          <Button size="sm" variant="primary" loading={busy} onClick={() => void connect()}>
            {t('connect')}
          </Button>
        )}
        {linked && !onlyMethod && (
          <Button size="sm" variant="danger" onClick={() => setConfirmOpen(true)}>
            {t('disconnect')}
          </Button>
        )}
      </div>
      <p className="mt-3 text-footnote text-slate-500">
        {onlyMethod ? t('onlyMethod') : linked ? t('linkedHint') : t('hint')}
      </p>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        className="max-w-sm"
        ariaLabel={t('disconnectTitle')}
      >
        <div className="text-center">
          <GoogleMark className="mx-auto h-11 w-11" />
          <h2 className="mt-4 text-title-3 font-semibold text-brand-900">
            {t('disconnectTitle')}
          </h2>
          <p className="mt-1.5 text-subhead text-slate-500">{t('disconnectText')}</p>
        </div>
        <div className="mt-6 space-y-2.5">
          <Button fullWidth size="lg" variant="danger" loading={busy} onClick={() => void unlink()}>
            {t('disconnectAction')}
          </Button>
          <Button
            fullWidth
            size="lg"
            variant="secondary"
            disabled={busy}
            onClick={() => setConfirmOpen(false)}
          >
            {t('cancel')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
