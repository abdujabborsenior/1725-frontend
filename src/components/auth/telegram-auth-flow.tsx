'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';

import {
  getErrorCode,
  getErrorDetails,
  getErrorMessage,
  telegramAuthApi,
} from '@/lib/api';
import type {
  TelegramAuthenticated,
  TelegramLinked,
  TelegramSession,
  TelegramSessionStatus,
  TelegramUnlinked,
} from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import { OtpInput } from '@/components/ui/otp-input';
import { TelegramMark } from '@/components/brand/telegram-mark';
import {
  AlertCircle,
  Check,
  CheckCircleFill,
  ChevronLeft,
  ChevronRight,
  Clock,
  Link2,
  Mail,
  PaperPlane,
  ShieldCheck,
  Spinner,
  UserPlus,
} from '@/components/icons';
import { cn } from '@/lib/utils';

type Mode = 'login' | 'link';
type TelegramPerson = TelegramUnlinked['telegram'];

type Phase =
  | { name: 'starting' }
  /** Seans bor: botni ochish + kodni kiritish */
  | { name: 'code' }
  /** Kod to'g'ri, lekin Telegram hech qaysi hisobga ulanmagan */
  | { name: 'choose'; person: TelegramPerson }
  | { name: 'linkForm'; person: TelegramPerson }
  | { name: 'expired' }
  | { name: 'failed'; message: string };

interface TelegramAuthFlowProps {
  /** `login` — mehmon (kirish yoki yangi hisob); `link` — kirgan foydalanuvchi */
  mode: Mode;
  onAuthenticated?: (res: TelegramAuthenticated) => void;
  onLinked?: (res: TelegramLinked) => void;
}

/** Botda "Start" bosilishini kutish paytidagi so'rov oralig'i. */
const POLL_MS = 2500;
/** Shuncha vaqt qolgan seans qayta ishlatilmaydi (foydalanuvchi ulgurmaydi). */
const REUSE_MARGIN_MS = 60_000;

/*
 * Seans `sessionStorage`da (faqat SHU tab): mobil'da Telegram ochilganda
 * brauzer fonga ketadi va xotira tanqisligida tabni qayta yuklashi mumkin —
 * qaytgan foydalanuvchi oqimni boshidan boshlamasin. Boshqa tabga yoki
 * qurilmaga o'tmaydi (seans id — kodni kiritish kaliti).
 */
const storageKey = (mode: Mode) => `mm_tg_session_${mode}`;

function loadSession(mode: Mode): TelegramSession | null {
  try {
    const raw = sessionStorage.getItem(storageKey(mode));
    if (!raw) return null;
    const s = JSON.parse(raw) as TelegramSession;
    return Date.parse(s.expiresAt) - Date.now() > REUSE_MARGIN_MS ? s : null;
  } catch {
    return null;
  }
}
function saveSession(mode: Mode, s: TelegramSession) {
  try {
    sessionStorage.setItem(storageKey(mode), JSON.stringify(s));
  } catch {
    /* maxfiy rejim — xotirasiz ishlayveradi */
  }
}
function clearSession(mode: Mode) {
  try {
    sessionStorage.removeItem(storageKey(mode));
  } catch {
    /* ignore */
  }
}

/**
 * **Telegram orqali kirish** oqimi (sheet ichida ishlatiladi).
 *
 *  1. Seans ochiladi → "Telegram'ni ochish" (`t.me/<bot>?start=…`).
 *  2. Foydalanuvchi botda "Start" bosadi → bot 6 xonali kod yuboradi;
 *     sayt holatni so'rab turadi va "Kod @username ga yuborildi" deydi.
 *  3. Kod kiritiladi (6-raqamda avtomatik yuboriladi).
 *     · Telegram ulangan → kirish; ulanmagan → "yangi hisob / mavjudiga ulash".
 *
 * Kod SAYTNING O'ZIDA kiritiladi — deep-link hech qachon o'zi kirish
 * bermaydi (havolani ushlab olgan odam boshqa brauzerdan kira olmaydi).
 */
export function TelegramAuthFlow({
  mode,
  onAuthenticated,
  onLinked,
}: TelegramAuthFlowProps) {
  const t = useTranslations('telegramAuth');
  const [phase, setPhase] = useState<Phase>({ name: 'starting' });
  const [session, setSession] = useState<TelegramSession | null>(null);
  const [status, setStatus] = useState<TelegramSessionStatus | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lastSubmitted = useRef('');
  const inFlight = useRef(false);

  /* ── Seans ─────────────────────────────────────────────────────── */

  const begin = useCallback(
    async (reuse: boolean) => {
      setPhase({ name: 'starting' });
      setStatus(null);
      setCode('');
      setCodeError(null);
      lastSubmitted.current = '';

      const cached = reuse ? loadSession(mode) : null;
      if (cached) {
        setSession(cached);
        setPhase({ name: 'code' });
        return;
      }
      clearSession(mode);
      try {
        const s =
          mode === 'link'
            ? await telegramAuthApi.linkStart()
            : await telegramAuthApi.start();
        saveSession(mode, s);
        setSession(s);
        setPhase({ name: 'code' });
      } catch (err) {
        setPhase({ name: 'failed', message: getErrorMessage(err) });
      }
    },
    [mode],
  );

  useEffect(() => {
    void begin(true);
  }, [begin]);

  const refreshStatus = useCallback(async () => {
    if (!session) return;
    try {
      const s = await telegramAuthApi.status(session.sessionId);
      if (s.state === 'expired') {
        clearSession(mode);
        setPhase((p) => (p.name === 'code' ? { name: 'expired' } : p));
        return;
      }
      setStatus(s);
    } catch {
      /* tarmoq uzilishi — keyingi urinishda */
    }
  }, [session, mode]);

  // Botda "Start" bosilishini kutish: faqat oyna KO'RINIB turganda so'raladi
  // (fondagi tab serverga yuk bermaydi); tabga qaytilganda darhol.
  const waiting = phase.name === 'code' && status?.state !== 'code_sent';
  useEffect(() => {
    if (phase.name !== 'code' || !session) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    const id = waiting ? window.setInterval(onVisible, POLL_MS) : undefined;
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (id) window.clearInterval(id);
    };
  }, [phase.name, session, waiting, refreshStatus]);

  useEffect(() => {
    if (session) void refreshStatus();
  }, [session, refreshStatus]);

  // Seans muddati tugashi (tanlov bosqichida server o'zi uzaytiradi).
  useEffect(() => {
    if (!session) return;
    const ms = Date.parse(session.expiresAt) - Date.now();
    const id = window.setTimeout(() => {
      clearSession(mode);
      setPhase((p) => (p.name === 'code' ? { name: 'expired' } : p));
    }, Math.max(0, ms));
    return () => window.clearTimeout(id);
  }, [session, mode]);

  /* ── Xatolar ───────────────────────────────────────────────────── */

  const toTerminal = useCallback(
    (err: unknown): boolean => {
      switch (getErrorCode(err)) {
        case 'TELEGRAM_SESSION_EXPIRED':
        case 'TELEGRAM_NOT_VERIFIED':
          clearSession(mode);
          setPhase({ name: 'expired' });
          return true;
        case 'TELEGRAM_ALREADY_LINKED_OTHER':
        case 'TELEGRAM_ACCOUNT_HAS_OTHER':
        case 'TELEGRAM_DISABLED':
          clearSession(mode);
          setPhase({ name: 'failed', message: getErrorMessage(err) });
          return true;
        default:
          return false;
      }
    },
    [mode],
  );

  /* ── Kodni tekshirish ──────────────────────────────────────────── */

  const submit = useCallback(
    async (value: string) => {
      if (!session || value.length !== 6 || inFlight.current) return;
      inFlight.current = true;
      lastSubmitted.current = value;
      setBusy(true);
      setCodeError(null);
      try {
        if (mode === 'link') {
          const res = await telegramAuthApi.linkConfirm(session.sessionId, value);
          clearSession(mode);
          onLinked?.(res);
          return;
        }
        const res = await telegramAuthApi.verify(session.sessionId, value);
        if (res.status === 'authenticated') {
          clearSession(mode);
          onAuthenticated?.(res);
          return;
        }
        setPhase({ name: 'choose', person: res.telegram });
      } catch (err) {
        if (toTerminal(err)) return;
        const left = getErrorDetails<{ attemptsLeft?: number }>(err)?.attemptsLeft;
        const base = getErrorMessage(err, t('error'));
        setCodeError(left ? `${base} ${t('attemptsLeft', { count: left })}` : base);
        setCode('');
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    },
    [session, mode, onAuthenticated, onLinked, toTerminal, t],
  );

  // 6-raqam kiritilganda avtomatik yuboriladi (xuddi shu xato kod qayta emas).
  useEffect(() => {
    if (code.length === 6 && code !== lastSubmitted.current) void submit(code);
  }, [code, submit]);

  /* ── Yangi hisob / mavjudiga ulash ─────────────────────────────── */

  async function createAccount() {
    if (!session || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const res = await telegramAuthApi.register(session.sessionId);
      clearSession(mode);
      onAuthenticated?.(res);
    } catch (err) {
      if (!toTerminal(err)) toast.error(getErrorMessage(err, t('error')));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  /* ── Render ────────────────────────────────────────────────────── */

  if (phase.name === 'choose') {
    return (
      <ChooseStep
        person={phase.person}
        busy={busy}
        onCreate={createAccount}
        onLink={() => setPhase({ name: 'linkForm', person: phase.person })}
      />
    );
  }

  if (phase.name === 'linkForm' && session) {
    return (
      <LinkExistingStep
        sessionId={session.sessionId}
        onBack={() => setPhase({ name: 'choose', person: phase.person })}
        onDone={(res) => {
          clearSession(mode);
          onAuthenticated?.(res);
        }}
        onTerminal={toTerminal}
      />
    );
  }

  if (phase.name === 'expired' || phase.name === 'failed') {
    const expired = phase.name === 'expired';
    return (
      <div className="flex flex-col items-center py-2 text-center">
        <span
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full',
            expired ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600',
          )}
        >
          {expired ? <Clock className="h-7 w-7" /> : <AlertCircle className="h-7 w-7" />}
        </span>
        <h2 className="mt-4 text-title-3 font-semibold text-brand-900">
          {expired ? t('expiredTitle') : t('failedTitle')}
        </h2>
        <p className="mt-1.5 max-w-xs text-subhead text-slate-500">
          {expired ? t('expiredText') : phase.message}
        </p>
        <Button className="mt-6" size="lg" fullWidth onClick={() => void begin(false)}>
          {t('restart')}
        </Button>
      </div>
    );
  }

  const sent = status?.state === 'code_sent';
  const who = status?.telegram?.username
    ? `@${status.telegram.username}`
    : status?.telegram?.firstName ?? null;

  return (
    <div>
      <div className="text-center">
        <TelegramMark className="mx-auto h-14 w-14" />
        <h2 className="mt-4 text-title-2 font-bold tracking-tight text-brand-900">
          {mode === 'link' ? t('titleLink') : t('title')}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xs text-subhead text-slate-500">
          {t('subtitle')}
        </p>
      </div>

      {phase.name === 'starting' || !session ? (
        <div className="flex min-h-[15rem] items-center justify-center gap-2 text-subhead text-slate-500">
          <Spinner className="h-5 w-5" /> {t('starting')}
        </div>
      ) : (
        <ol className="mt-6 space-y-6">
          {/* 1-qadam: botni ochish */}
          <li>
            <StepLabel n={1} done={sent}>
              {t('step1')}
            </StepLabel>
            <a
              href={session.deepLink}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'mt-3 flex h-[50px] w-full items-center justify-center gap-2 rounded-ios-lg px-6 text-body font-semibold',
                'transition-[background-color,box-shadow,transform] duration-150 ease-ios active:scale-[0.98]',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-500/25',
                sent
                  ? 'border border-slate-200 bg-white text-brand-900 hover:border-accent-200 hover:bg-accent-50 hover:text-accent-700'
                  : 'hv-sheen bg-accent-600 text-white hover:shadow-[0_10px_26px_-12px_rgba(0,113,227,0.75)] active:bg-accent-700',
              )}
            >
              <PaperPlane className="h-5 w-5" />
              {sent ? t('openBotAgain') : t('openBot')}
            </a>
          </li>

          {/* 2-qadam: kodni kiritish */}
          <li>
            <StepLabel n={2}>{t('step2')}</StepLabel>
            <div className="mt-3 flex justify-center">
              <OtpInput
                value={code}
                onChange={(v) => {
                  setCode(v);
                  if (codeError) setCodeError(null);
                }}
                error={!!codeError}
                ariaLabel={t('codeAria')}
              />
            </div>
            <p
              aria-live="polite"
              className={cn(
                'mt-3 flex min-h-[1.25rem] items-center justify-center gap-1.5 text-center text-footnote',
                codeError ? 'text-rose-600' : 'text-slate-500',
              )}
            >
              {codeError ? (
                codeError
              ) : sent ? (
                <>
                  <CheckCircleFill className="h-4 w-4 shrink-0 text-emerald-600" />
                  {/* Bitta oqim-element: flex `gap` so'z orasiga bo'shliq qo'shmasin */}
                  <span>
                    {who
                      ? t.rich('codeSent', {
                          name: () => (
                            <span translate="no" className="font-medium text-brand-900">
                              {who}
                            </span>
                          ),
                        })
                      : t('codeSentNoName')}
                  </span>
                </>
              ) : (
                <>
                  <Spinner className="h-3.5 w-3.5 shrink-0" />
                  <span>{t('waiting')}</span>
                </>
              )}
            </p>
          </li>
        </ol>
      )}

      {session && phase.name === 'code' && (
        <>
          <Button
            className="mt-6"
            size="lg"
            fullWidth
            loading={busy}
            disabled={code.length !== 6}
            onClick={() => void submit(code)}
          >
            {t('verify')}
          </Button>
          {/* Ikonka matn OQIMIDA — ikki qatorga o'ralganda chetda "osilib" qolmaydi */}
          <p className="mx-auto mt-4 max-w-xs text-balance text-center text-footnote text-slate-500">
            <ShieldCheck className="me-1 inline-block h-4 w-4 align-[-3px] text-accent-600" />
            {t('hint')}
          </p>
          <div className="mt-2 text-center">
            <button
              type="button"
              onClick={() => void begin(false)}
              className="tappable inline-flex min-h-[40px] items-center rounded-full px-3 text-subhead font-medium text-accent-600 hover:text-accent-700"
            >
              {t('restart')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ═════════════════════════ Bo'laklar ═════════════════════════ */

function StepLabel({
  n,
  done,
  children,
}: {
  n: number;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <p className="flex items-center gap-2.5 text-callout font-medium text-brand-900">
      <span
        aria-hidden
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-footnote font-semibold tabular-nums transition-colors duration-200',
          done ? 'bg-emerald-600 text-white' : 'bg-accent-50 text-accent-700',
        )}
        translate="no"
      >
        {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : n}
      </span>
      {children}
    </p>
  );
}

function ChooseStep({
  person,
  busy,
  onCreate,
  onLink,
}: {
  person: TelegramPerson;
  busy: boolean;
  onCreate: () => void;
  onLink: () => void;
}) {
  const t = useTranslations('telegramAuth');
  return (
    <div>
      <div className="text-center">
        <TelegramMark className="mx-auto h-12 w-12" />
        <h2 className="mt-4 text-title-2 font-bold tracking-tight text-brand-900">
          {t('chooseTitle', { name: person.firstName })}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xs text-subhead text-slate-500">
          {t('chooseText')}
        </p>
      </div>

      <div className="mt-6 space-y-2.5">
        <OptionRow
          icon={<UserPlus className="h-5 w-5" />}
          title={t('createTitle')}
          text={t('createText')}
          onClick={onCreate}
          loading={busy}
          emphasis
        />
        <OptionRow
          icon={<Link2 className="h-5 w-5" />}
          title={t('linkTitle')}
          text={t('linkText')}
          onClick={onLink}
          disabled={busy}
        />
      </div>
    </div>
  );
}

function OptionRow({
  icon,
  title,
  text,
  onClick,
  loading,
  disabled,
  emphasis,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  emphasis?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'group flex w-full items-center gap-3.5 rounded-ios-xl bg-white p-3.5 text-start',
        'ring-1 ring-slate-900/[0.07] transition-[box-shadow,background-color,transform] duration-200 ease-ios',
        'enabled:hover:bg-accent-50/50 enabled:hover:ring-accent-200 active:scale-[0.99]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500',
        'disabled:cursor-not-allowed disabled:opacity-60',
      )}
    >
      <span
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-ios-md',
          emphasis ? 'bg-accent-600 text-white' : 'bg-accent-50 text-accent-700',
        )}
      >
        {loading ? <Spinner className="h-5 w-5" /> : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-brand-900">{title}</span>
        <span className="mt-0.5 block text-footnote text-slate-500">{text}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ease-ios group-enabled:group-hover:translate-x-0.5 group-enabled:group-hover:text-accent-600 rtl:group-enabled:group-hover:-translate-x-0.5" />
    </button>
  );
}

function LinkExistingStep({
  sessionId,
  onBack,
  onDone,
  onTerminal,
}: {
  sessionId: string;
  onBack: () => void;
  onDone: (res: TelegramAuthenticated) => void;
  onTerminal: (err: unknown) => boolean;
}) {
  const t = useTranslations('telegramAuth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy || !email || !password) return;
    setBusy(true);
    setError(null);
    try {
      onDone(await telegramAuthApi.linkExisting(sessionId, email.trim(), password));
    } catch (err) {
      if (!onTerminal(err)) setError(getErrorMessage(err, t('error')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <button
        type="button"
        onClick={onBack}
        className="tappable -ms-2 inline-flex min-h-[40px] items-center gap-0.5 rounded-full px-2 text-body text-accent-600 hover:text-accent-700"
      >
        <ChevronLeft className="h-5 w-5" /> {t('back')}
      </button>
      <h2 className="mt-3 text-title-2 font-bold tracking-tight text-brand-900">
        {t('linkFormTitle')}
      </h2>
      <p className="mt-1.5 text-subhead text-slate-500">{t('linkFormText')}</p>

      <div className="mt-5 space-y-4">
        <Input
          label={t('emailLabel')}
          type="email"
          autoComplete="email"
          placeholder={t('emailPlaceholder')}
          icon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
        <PasswordField
          label={t('passwordLabel')}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error ?? undefined}
        />
      </div>

      <Button
        type="submit"
        className="mt-6"
        size="lg"
        fullWidth
        loading={busy}
        disabled={!email || !password}
      >
        {t('linkSubmit')}
      </Button>
    </form>
  );
}
