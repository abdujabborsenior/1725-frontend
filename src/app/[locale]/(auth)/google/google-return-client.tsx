'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import { Link } from '@/i18n/navigation';
import { AuthCard } from '@/components/auth/auth-shell';
import { GoogleMark } from '@/components/brand/google-mark';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/password-field';
import { AlertCircle, Clock, ShieldCheck, Spinner } from '@/components/icons';
import { getErrorMessage, googleAuthApi } from '@/lib/api';
import { navigateAfterAuthChange } from '@/lib/auth-navigation';
import { consumeNext } from '@/components/auth/next-capture';
import { useAuthStore } from '@/store/auth.store';
import type { GoogleAuthenticated } from '@/types';
import { cn } from '@/lib/utils';

/**
 * Chek BIR MARTALIK: React StrictMode (dev) effektni ikki marta chaqiradi va
 * ikkinchi urinish «muddati o'tgan» xatosini berardi. Modul darajasidagi
 * to'plam — komponent qayta mount bo'lsa ham saqlanadi.
 */
const attempted = new Set<string>();

type Phase =
  | { name: 'working' }
  | { name: 'password'; email: string; ticket: string }
  | { name: 'error'; message: string; kind: 'expired' | 'cancelled' | 'failed' };

/** Faqat ichki yo'l — open-redirect qalqoni (`next-capture` bilan AYNI qoida). */
function safeInternal(path: string | null): string | null {
  if (!path || path[0] !== '/') return null;
  if (path[1] === '/' || path[1] === '\\') return null;
  return path;
}

/**
 * **Google oqimidan qaytish.**
 *
 *  1. URL'dagi bir martalik chek (`?t=`) darhol tarixdan tozalanadi.
 *  2. Chek almashtiriladi: kirish / ulash / «parolni kiriting» qadami.
 *  3. Kirishdan keyin navigatsiya TO'LIQ yuklash bilan
 *     (`navigateAfterAuthChange`) — mehmon davridagi Router Cache
 *     redirect'lari qolib ketmasin (2026-08-31 darsi).
 */
export function GoogleReturnClient() {
  const t = useTranslations('googleAuth');
  const setAuth = useAuthStore((s) => s.setAuth);
  const [phase, setPhase] = useState<Phase>({ name: 'working' });
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const target = useRef<string | null>(null);
  const isLink = useRef(false);

  const finish = useCallback(
    (res: GoogleAuthenticated) => {
      setAuth(res.accessToken, res.refreshToken, res.user);
      toast.success(
        res.isNewUser ? res.message : t('welcome', { name: res.user.fullName }),
      );
      navigateAfterAuthChange(target.current ?? consumeNext() ?? '/problems');
    },
    [setAuth, t],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ticket = params.get('t');
    const error = params.get('error');
    target.current = safeInternal(params.get('next'));
    isLink.current = params.get('p') === 'link';

    // Chek va xato kodi manzil satrida QOLMAYDI: tarix, `Referer` va
    // tasodifiy ulashishdan himoya (chek bir martalik bo'lsa ham).
    window.history.replaceState(null, '', window.location.pathname);

    if (error) {
      /*
       * Backend redirect'idagi xato kodi → lug'at matni. ⚠️ `t()` ga
       * O'ZGARUVCHI kalit BERILMAYDI: u next-intl'ning tip birikmasini
       * portlatadi (TS2590 — «union type too complex»). Shuning uchun
       * har bir holat LITERAL kalit bilan yoziladi. Noma'lum kod umumiy
       * matnga tushadi — xom kod EKRANGA chiqmaydi (2026-08-19 darsi).
       */
      setPhase({
        name: 'error',
        message:
          error === 'GOOGLE_DISABLED'
            ? t('errors.disabled')
            : error === 'GOOGLE_STATE_EXPIRED'
              ? t('errors.expired')
              : error === 'GOOGLE_ACCESS_DENIED'
                ? t('errors.cancelled')
                : error === 'GOOGLE_UPSTREAM'
                  ? t('errors.upstream')
                  : t('errors.generic'),
        kind:
          error === 'GOOGLE_STATE_EXPIRED'
            ? 'expired'
            : error === 'GOOGLE_ACCESS_DENIED'
              ? 'cancelled'
              : 'failed',
      });
      return;
    }
    if (!ticket) {
      setPhase({ name: 'error', message: t('errors.expired'), kind: 'expired' });
      return;
    }
    if (attempted.has(ticket)) return;
    attempted.add(ticket);

    void (async () => {
      try {
        const res = await googleAuthApi.exchange(ticket);
        if (res.status === 'authenticated') {
          finish(res);
          return;
        }
        if (res.status === 'linked') {
          toast.success(res.message);
          navigateAfterAuthChange(target.current ?? '/settings');
          return;
        }
        setPhase({ name: 'password', email: res.email, ticket: res.ticket });
      } catch (err) {
        setPhase({
          name: 'error',
          message: getErrorMessage(err, t('errors.generic')),
          kind: 'failed',
        });
      }
    })();
  }, [t, finish]);

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (phase.name !== 'password' || busy || !password) return;
    setBusy(true);
    try {
      finish(await googleAuthApi.linkExisting(phase.ticket, password));
    } catch (err) {
      toast.error(getErrorMessage(err, t('errors.generic')));
      setPassword('');
    } finally {
      setBusy(false);
    }
  }

  /* ── «Hisobingiz paroli» qadami ──────────────────────────────── */
  if (phase.name === 'password') {
    return (
      <AuthCard title={t('linkTitle')} subtitle={t('linkText', { email: phase.email })}>
        <form onSubmit={submitPassword} className="space-y-5" noValidate>
          <PasswordField
            label={t('passwordLabel')}
            placeholder={t('passwordPlaceholder')}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={busy}
            disabled={!password}
          >
            {t('linkSubmit')}
          </Button>
        </form>
        <p className="mx-auto mt-5 max-w-xs text-balance text-center text-footnote text-slate-500">
          <ShieldCheck className="me-1 inline-block h-4 w-4 align-[-3px] text-accent-600" />
          {t('linkHint')}
        </p>
        <div className="hairline-t mt-6 pt-5 text-center">
          <Link
            href="/forgot-password"
            className="text-subhead font-medium text-accent-600 transition-colors hover:text-accent-700"
          >
            {t('forgotPassword')}
          </Link>
        </div>
      </AuthCard>
    );
  }

  /* ── Xato / bekor qilish ─────────────────────────────────────── */
  if (phase.name === 'error') {
    const expired = phase.kind === 'expired' || phase.kind === 'cancelled';
    return (
      <AuthCard title={t('returnTitle')}>
        <div className="flex flex-col items-center py-2 text-center">
          <span
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-full',
              expired ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600',
            )}
          >
            {expired ? (
              <Clock className="h-7 w-7" />
            ) : (
              <AlertCircle className="h-7 w-7" />
            )}
          </span>
          <p className="mt-4 max-w-xs text-subhead text-slate-600">{phase.message}</p>
          <Button
            className="mt-6"
            size="lg"
            fullWidth
            onClick={() =>
              navigateAfterAuthChange(isLink.current ? '/settings' : '/login')
            }
          >
            {isLink.current ? t('backToSettings') : t('backToLogin')}
          </Button>
        </div>
      </AuthCard>
    );
  }

  /* ── Kutish (chek almashtirilmoqda) ──────────────────────────── */
  return (
    <AuthCard title={t('returnTitle')} subtitle={t('returnSubtitle')}>
      <div className="flex min-h-[9rem] flex-col items-center justify-center gap-3">
        <GoogleMark className="h-10 w-10" />
        <p className="flex items-center gap-2 text-subhead text-slate-500">
          <Spinner className="h-4 w-4" /> {t('working')}
        </p>
      </div>
    </AuthCard>
  );
}
