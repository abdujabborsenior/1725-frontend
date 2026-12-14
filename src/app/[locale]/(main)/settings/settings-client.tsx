'use client';

import { useRouter } from '@/i18n/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft, ChevronRight, Save, KeyRound, Spinner, User as UserIcon, AtSign, Check, X, IdCard, Language,
} from '@/components/icons';
import { usersApi, chatApi, getErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { useDebounce } from '@/lib/use-debounce';
import { UZ_REGIONS, SCHOOL_GRADES, UNIVERSITY_COURSES } from '@/lib/constants';
import { Input } from '@/components/ui/input';
import { PasswordField, isPasswordValid } from '@/components/ui/password-field';
import { Select } from '@/components/ui/select';
import { DevicePermissions } from '@/components/settings/device-permissions';
import { TelegramConnection } from '@/components/settings/telegram-connection';
import { GoogleConnection } from '@/components/settings/google-connection';
import { LanguageList } from '@/components/i18n/language-switcher';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ImageUpload } from '@/components/ui/image-upload';
import type { User } from '@/types';
import toast from 'react-hot-toast';

export function SettingsClient() {
  const qc = useQueryClient();
  const t = useTranslations('settings');
  const tc = useTranslations('common');
  const tr = useTranslations('regions');
  const tlang = useTranslations('lang');
  const router = useRouter();
  const { user, token, refreshToken, hasHydrated, setAuth, setUser } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !token) router.replace('/login');
  }, [hasHydrated, token, router]);

  const { data: me, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: () => usersApi.me(),
    enabled: !!token,
  });

  // Profile form
  const [form, setForm] = useState({
    fullName: '', age: '', region: '', district: '',
    school: '', grade: '', university: '', course: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (me) {
      setForm({
        fullName: me.fullName ?? '',
        age: me.age != null ? String(me.age) : '',
        region: me.region ?? '',
        district: me.district ?? '',
        school: me.school ?? '',
        grade: me.grade != null ? String(me.grade) : '',
        university: me.university ?? '',
        course: me.course != null ? String(me.course) : '',
      });
    }
  }, [me]);

  // Public profile form
  const [pub, setPub] = useState({
    username: '', headline: '', bio: '', avatarUrl: '' as string | null, coverUrl: '' as string | null,
  });
  const [savingPub, setSavingPub] = useState(false);

  useEffect(() => {
    if (me) {
      setPub({
        username: me.username ?? '',
        headline: me.headline ?? '',
        bio: me.bio ?? '',
        avatarUrl: me.avatarUrl ?? null,
        coverUrl: me.coverUrl ?? null,
      });
    }
  }, [me]);

  const debouncedUsername = useDebounce(pub.username, 400);
  const usernameChanged = !!me && debouncedUsername.toLowerCase() !== (me.username ?? '');
  const usernameValid = /^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(debouncedUsername);
  const { data: availability, isFetching: checkingUsername } = useQuery({
    queryKey: ['username-available', debouncedUsername],
    queryFn: () => usersApi.usernameAvailable(debouncedUsername),
    enabled: usernameChanged && usernameValid,
  });

  // Password form
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingPw, setSavingPw] = useState(false);
  /*
   * Hisobda parol bormi. ⚠️ `undefined` — ESKI backend (maydonni hali
   * qaytarmaydi): avvalgi xulq saqlanadi (joriy parol so'raladi), ya'ni
   * deploy tartibi muhim emas.
   */
  const hasPassword = me?.hasPassword !== false;

  // Variantlar: qiymat — bazadagi kanonik qiymat, yorliq — joriy tilda
  const regionOptions = useMemo(
    () => [
      { value: '', label: t('personal.regionNone') },
      ...UZ_REGIONS.map((r) => ({ value: r.value, label: tr(r.key) })),
    ],
    [t, tr],
  );
  const gradeOptions = useMemo(
    () => [
      { value: '', label: '—' },
      ...SCHOOL_GRADES.map((g) => ({ value: String(g), label: t('personal.gradeOption', { grade: String(g) }) })),
    ],
    [t],
  );
  const courseOptions = useMemo(
    () => [
      { value: '', label: '—' },
      ...UNIVERSITY_COURSES.map((c) => ({ value: String(c), label: t('personal.courseOption', { course: String(c) }) })),
    ],
    [t],
  );

  const role = me?.role ?? user?.role;
  const isSchool = role === 'school_student';
  const isUniversity = role === 'university_student';

  async function saveProfile() {
    setSavingProfile(true);
    try {
      const payload: Record<string, unknown> = { fullName: form.fullName.trim() };
      // Yosh ixtiyoriy — bo'sh qoldirilsa null (tozalash ham mumkin)
      payload.age = form.age ? Number(form.age) : null;
      if (form.region) payload.region = form.region;
      if (isSchool) {
        if (form.district) payload.district = form.district;
        if (form.school) payload.school = form.school;
        if (form.grade) payload.grade = Number(form.grade);
      }
      if (isUniversity) {
        if (form.university) payload.university = form.university;
        if (form.course) payload.course = Number(form.course);
      }
      const updated = await usersApi.updateProfile(payload);
      if (token && refreshToken) setAuth(token, refreshToken, updated);
      toast.success(t('personal.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePublicProfile() {
    if (!me) return;
    if (usernameChanged) {
      if (!usernameValid) return toast.error(t('public.usernameInvalid'));
      if (availability && !availability.available) return toast.error(t('public.usernameTaken'));
    }
    setSavingPub(true);
    try {
      if (usernameChanged && usernameValid) {
        await usersApi.setUsername(pub.username.trim());
      }
      const updated = await usersApi.updateProfile({
        headline: pub.headline.trim(),
        bio: pub.bio.trim(),
        avatarUrl: pub.avatarUrl ?? undefined,
        coverUrl: pub.coverUrl ?? undefined,
      });
      setUser(updated);
      toast.success(t('public.saved'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPub(false);
    }
  }

  async function savePassword() {
    if (!isPasswordValid(pw.newPassword)) {
      return toast.error(t('password.invalid'));
    }
    if (pw.newPassword !== pw.confirm) return toast.error(t('password.mismatch'));
    setSavingPw(true);
    try {
      const res = await usersApi.changePassword({
        // Parol YO'Q bo'lsa «joriy parol» umuman yuborilmaydi (server uni
        // shu holatda talab ham qilmaydi) — bo'sh satr yubormaymiz.
        ...(hasPassword ? { currentPassword: pw.currentPassword } : {}),
        newPassword: pw.newPassword,
      });
      toast.success(res.message ?? t('password.changed'));
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      // Endi parol bor — forma «o'zgartirish» rejimiga o'tadi (qayta
      // so'rovsiz: keshdagi `me` joyida yangilanadi).
      if (!hasPassword) {
        qc.setQueryData<User>(['me'], (old) =>
          old ? { ...old, hasPassword: true } : old,
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  if (isLoading || !me) {
    // Sozlamalar skeletoni — forma shakli (spinner o'rniga)
    return (
      <div className="max-w-2xl mx-auto space-y-6" aria-hidden>
        <div className="skeleton h-7 w-40 rounded-md" />
        {[0, 1].map((card) => (
          <div key={card} className="space-y-5 rounded-ios-2xl bg-white p-5 sm:p-6">
            <div className="skeleton h-4 w-36 rounded-md" />
            {[0, 1, 2].map((f) => (
              <div key={f} className="space-y-1.5">
                <div className="skeleton h-3 w-20 rounded" />
                <div className="skeleton h-12 w-full rounded-ios-md" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button
        onClick={() => router.push('/profile')}
        className="tappable -ms-1 -my-2 flex min-h-[38px] items-center gap-0.5 py-2 text-body text-accent-700"
      >
        <ChevronLeft className="h-[19px] w-[19px]" strokeWidth={3} /> {t('back')}
      </button>

      <h1 className="text-large-title font-bold tracking-tight text-brand-900">{t('title')}</h1>

      {/* Public profile */}
      <div className="space-y-5 rounded-ios-2xl bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-title-3 font-semibold text-brand-900">
            <IdCard className="h-4 w-4" /> {t('public.title')}
          </h2>
          {me.username && (
            <button
              onClick={() => router.push(`/u/${me.username}`)}
              className="tappable -my-2 flex min-h-[34px] items-center gap-0.5 py-2 text-footnote font-medium text-accent-700"
            >
              {t('public.view')}
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={3} />
            </button>
          )}
        </div>

        <ImageUpload
          label={t('public.cover')}
          aspect="wide"
          value={pub.coverUrl}
          uploader={chatApi.upload}
          onChange={(url) => setPub((p) => ({ ...p, coverUrl: url }))}
        />

        <div className="flex items-end gap-4">
          <ImageUpload
            label={t('public.avatar')}
            aspect="logo"
            rounded
            value={pub.avatarUrl}
            uploader={chatApi.upload}
            onChange={(url) => setPub((p) => ({ ...p, avatarUrl: url }))}
            className="w-[120px]"
          />
          <div className="flex-1">
            <Input
              label={t('public.username')}
              icon={<AtSign className="h-4 w-4" />}
              placeholder="username"
              value={pub.username}
              onChange={(e) => setPub((p) => ({ ...p, username: e.target.value.toLowerCase() }))}
              rightIcon={
                usernameChanged && usernameValid ? (
                  checkingUsername ? (
                    <Spinner className="h-4 w-4 animate-spin text-slate-400" />
                  ) : availability?.available ? (
                    <Check className="h-4 w-4 text-accent-600" />
                  ) : (
                    <X className="h-4 w-4 text-rose-500" />
                  )
                ) : undefined
              }
              hint={t('public.usernameHint')}
            />
          </div>
        </div>

        <Input
          label={t('public.headline')}
          placeholder={t('public.headlinePlaceholder')}
          maxLength={120}
          value={pub.headline}
          onChange={(e) => setPub((p) => ({ ...p, headline: e.target.value }))}
        />

        <Textarea
          label={t('public.bio')}
          rows={3}
          maxLength={300}
          count={{ current: pub.bio.length, max: 300 }}
          value={pub.bio}
          onChange={(e) => setPub((p) => ({ ...p, bio: e.target.value }))}
        />

        <Button variant="accent" loading={savingPub} onClick={savePublicProfile}>
          <Save className="h-4 w-4" /> {t('public.save')}
        </Button>
      </div>

      {/* Profile */}
      <div className="space-y-5 rounded-ios-2xl bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-title-3 font-semibold text-brand-900">
          <UserIcon className="h-4 w-4" /> {t('personal.title')}
        </h2>

        <Input
          label={t('personal.fullName')}
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('personal.age')}
            type="number"
            placeholder="—"
            value={form.age}
            onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
          />
          <Select
            label={t('personal.region')}
            value={form.region}
            onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
            options={regionOptions}
          />
        </div>

        {isSchool && (
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('personal.district')} value={form.district}
              onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))} />
            <Input label={t('personal.school')} value={form.school}
              onChange={(e) => setForm((f) => ({ ...f, school: e.target.value }))} />
            <Select label={t('personal.grade')} value={form.grade}
              onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
              options={gradeOptions} />
          </div>
        )}

        {isUniversity && (
          <div className="grid grid-cols-2 gap-4">
            <Input label={t('personal.university')} value={form.university}
              onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))} />
            <Select label={t('personal.course')} value={form.course}
              onChange={(e) => setForm((f) => ({ ...f, course: e.target.value }))}
              options={courseOptions} />
          </div>
        )}

        <Button variant="accent" loading={savingProfile} onClick={saveProfile}>
          <Save className="h-4 w-4" /> {tc('save')}
        </Button>
      </div>

      {/* Email (read-only). Telegram orqali ochilgan hisobda email yo'q —
          karta ko'rsatilmaydi (bo'sh qator "nega yo'q?" savolini tug'dirardi). */}
      {me.email && (
      <div className="rounded-ios-2xl bg-white p-5 sm:p-6">
        <h2 className="mb-3 text-title-3 font-semibold text-brand-900">{t('email.title')}</h2>
        {/* Uzun email tor ekranda qatorni kengaytirib yubormasin:
            manzil qisqaradi, tamg'a esa hech qachon siqilmaydi. */}
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-body text-brand-900">{me.email}</span>
          {me.isEmailVerified && (
            <span className="inline-flex shrink-0 items-center gap-1 text-footnote font-medium text-accent-700">
              <Check className="h-3.5 w-3.5" strokeWidth={3} /> {t('email.verified')}
            </span>
          )}
        </div>
        <p className="mt-1 text-footnote text-slate-500">{t('email.readonly')}</p>
      </div>
      )}

      {/* Tashqi kirish usullari — ulash / uzish (parolsiz kirish kanallari) */}
      <GoogleConnection me={me} />
      <TelegramConnection me={me} />

      {/*
        Parol — faqat EMAIL bor hisobda (parol bilan kirish email orqali
        bo'ladi). Ikki holat:
         · parol BOR → «Parolni o'zgartirish» (joriy parol majburiy);
         · parol YO'Q (Google orqali ochilgan hisob) → «Parol o'rnatish».
        ⚠️ Ilgari bu yerda HAR DOIM joriy parol so'ralardi — Google hisobida
        bu hech qachon o'tmaydigan TUZOQ edi (2026-11-26).
      */}
      {me.email && (
      <div className="space-y-5 rounded-ios-2xl bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-title-3 font-semibold text-brand-900">
          <KeyRound className="h-4 w-4" />
          {hasPassword ? t('password.title') : t('password.setTitle')}
        </h2>
        {!hasPassword && (
          <p className="-mt-2 text-footnote text-slate-500">{t('password.setHint')}</p>
        )}
        {hasPassword && (
          <PasswordField
            label={t('password.current')}
            placeholder={t('password.currentPlaceholder')}
            autoComplete="current-password"
            value={pw.currentPassword}
            onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            label={t('password.new')}
            placeholder={t('password.newPlaceholder')}
            autoComplete="new-password"
            rules
            value={pw.newPassword}
            onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
          />
          <PasswordField
            label={t('password.confirm')}
            placeholder={t('password.confirmPlaceholder')}
            autoComplete="new-password"
            value={pw.confirm}
            onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
            error={pw.confirm.length > 0 && pw.confirm !== pw.newPassword ? t('password.mismatch') : undefined}
          />
        </div>
        <Button
          variant="primary"
          loading={savingPw}
          disabled={
            (hasPassword && !pw.currentPassword) ||
            !isPasswordValid(pw.newPassword) ||
            pw.newPassword !== pw.confirm
          }
          onClick={savePassword}
        >
          <KeyRound className="h-4 w-4" />
          {hasPassword ? t('password.submit') : t('password.setSubmit')}
        </Button>
      </div>
      )}

      {/*
        Til — iOS Sozlamalar naqshi: bo'lim sarlavhasi va inset-grouped
        ro'yxat sahifa fonida (ichida tanlash qatorlari — kartaga o'ralmaydi).
        `LanguageList` o'zi uch tildagi kichik izoh qatorini ham chizadi.
      */}
      <section>
        <h2 className="mb-2 flex items-center gap-2 px-4 text-title-3 font-semibold text-brand-900">
          <Language className="h-4 w-4" /> {tlang('label')}
        </h2>
        <LanguageList />
      </section>

      {/* Qurilma ruxsatlari — kamera/mikrofon/galereya */}
      <DevicePermissions />
    </div>
  );
}
