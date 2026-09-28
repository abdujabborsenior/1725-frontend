'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { TelegramMark } from '@/components/brand/telegram-mark';
import { TelegramAuthFlow } from '@/components/auth/telegram-auth-flow';
import { getErrorMessage, telegramAuthApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import type { TelegramLinked, User } from '@/types';

/**
 * Sozlamalar → Telegram: hisobga Telegram'ni ulash yoki uzish.
 *
 * Ulangach foydalanuvchi saytga PAROLSIZ — bot yuborgan kod bilan kiradi.
 * Uzish faqat boshqa kirish usuli (email + parol) bo'lsa mumkin — aks holda
 * foydalanuvchi o'z hisobidan butunlay qulflanib qolardi (server ham rad
 * etadi; bu yerda tugma umuman ko'rsatilmaydi).
 */
export function TelegramConnection({ me }: { me: User }) {
  const t = useTranslations('telegramAuth.settings');
  const tf = useTranslations('telegramAuth');
  const qc = useQueryClient();
  const { user, setUser } = useAuthStore();
  const [linkOpen, setLinkOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const linked = !!me.telegramLinkedAt;
  const onlyMethod = linked && !me.email;

  function patchMe(patch: Partial<User>) {
    qc.setQueryData<User>(['me'], (old) => (old ? { ...old, ...patch } : old));
    if (user) setUser({ ...user, ...patch });
  }

  function onLinked(res: TelegramLinked) {
    setLinkOpen(false);
    patchMe({
      telegramUsername: res.telegramUsername,
      telegramLinkedAt: res.telegramLinkedAt,
    });
    toast.success(res.message);
  }

  async function unlink() {
    setBusy(true);
    try {
      const res = await telegramAuthApi.unlink();
      patchMe({ telegramUsername: null, telegramLinkedAt: null });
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
        <TelegramMark className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-brand-900">Telegram</p>
          <p className="truncate text-footnote text-slate-500">
            {linked ? (
              me.telegramUsername ? (
                <span translate="no">@{me.telegramUsername}</span>
              ) : (
                t('linked')
              )
            ) : (
              t('notLinked')
            )}
          </p>
        </div>
        {!linked && (
          <Button size="sm" variant="primary" onClick={() => setLinkOpen(true)}>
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
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        className="max-w-md"
        closeButton
        ariaLabel={tf('titleLink')}
      >
        {linkOpen && <TelegramAuthFlow mode="link" onLinked={onLinked} />}
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        className="max-w-sm"
        ariaLabel={t('disconnectTitle')}
      >
        <div className="text-center">
          <TelegramMark className="mx-auto h-12 w-12" />
          <h2 className="mt-4 text-title-3 font-semibold text-brand-900">
            {t('disconnectTitle')}
          </h2>
          <p className="mt-1.5 text-subhead text-slate-500">{t('disconnectText')}</p>
        </div>
        <div className="mt-6 space-y-2.5">
          <Button fullWidth size="lg" variant="danger" loading={busy} onClick={() => void unlink()}>
            {t('disconnectAction')}
          </Button>
          <Button fullWidth size="lg" variant="secondary" disabled={busy} onClick={() => setConfirmOpen(false)}>
            {t('cancel')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
