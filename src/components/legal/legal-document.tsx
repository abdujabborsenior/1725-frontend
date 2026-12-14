import { getTranslations } from 'next-intl/server';

import { ShieldCheck, Mail, PaperPlane } from '@/components/icons';
import type { AppLocale } from '@/i18n/routing';
import { createDateFormatter, type TimeTranslator } from '@/lib/date';
import { SITE } from '@/lib/site';

/**
 * Huquqiy hujjat (Maxfiylik siyosati / Foydalanish shartlari) — SERVER
 * komponenti.
 *
 * Nega matn lug'atda (`messages/*.json` → `legal`), komponentda emas:
 * hujjat besh tilda bir xil tuzilishda bo'lishi SHART (§9), `i18n:check`
 * esa bo'limlar to'plamining tillar bo'ylab AYNI ekanini tekshiradi — bir
 * tilda bo'lim unutilsa build'da aytiladi.
 *
 * Nega `t.raw()` va bo'limlar massivi, har bo'limga alohida `t('…')` emas:
 * `t()` ga O'ZGARUVCHI kalit berilsa next-intl'ning tip birikmasi portlaydi
 * (TS2590 — CLAUDE.md dagi ma'lum tuzoq). Butun hujjat bitta obyekt bo'lib
 * o'qiladi, tartib esa JSON'dagi kalitlar tartibidan keladi.
 *
 * Matn brauzerga JS bo'lib yuborilmaydi (server komponenti) — sahifa
 * statik HTML bo'lib chiqadi, ya'ni uzun hujjat bundle'ni oshirmaydi.
 */

export interface LegalSection {
  /** Bo'lim sarlavhasi */
  h: string;
  /** Bo'lim matni — bo'sh qator bilan ajratilgan paragraflar */
  p?: string;
  /** Ro'yxat bandlari (tartib — kalitlar tartibi) */
  items?: Record<string, string>;
}

export interface LegalDoc {
  title: string;
  subtitle: string;
  intro: string;
  sections: Record<string, LegalSection>;
}

/** Hujjat oxirgi marta o'zgargan sana — IKKALA hujjat uchun bitta joyda. */
export const LEGAL_UPDATED_AT = '2026-12-14T00:00:00.000Z';

export async function LegalDocument({
  locale,
  doc,
}: {
  locale: AppLocale;
  /** Qaysi hujjat — lug'atdagi `legal.<doc>` */
  doc: 'privacy' | 'terms';
}) {
  const t = await getTranslations({ locale, namespace: 'legal' });
  const tTime = await getTranslations({ locale, namespace: 'time' });
  const updated = createDateFormatter(tTime as unknown as TimeTranslator).formatDate(
    LEGAL_UPDATED_AT,
  );

  /*
   * Butun hujjat BITTA obyekt bo'lib o'qiladi (yuqoridagi izohga qarang).
   * `t.raw` ning kalit tipi butun lug'at bo'ylab qurilgan birikma bo'lgani
   * uchun unga o'zgaruvchi berib bo'lmaydi — shuning uchun shu bitta joyda
   * `(key: string)` ko'rinishiga keltiriladi. Qiymat esa `LegalDoc` shakliga
   * solishtiriladi va tuzilish pariteti `i18n:check` bilan kafolatlanadi.
   */
  const raw = t.raw as unknown as (key: string) => unknown;
  const data = raw(doc) as LegalDoc;
  const sections = Object.entries(data.sections);

  return (
    <article className="mx-auto max-w-3xl">
      {/* ── Sarlavha ───────────────────────────────────────────────── */}
      <header>
        <p className="mb-1.5 inline-flex items-center gap-1.5 text-footnote font-semibold uppercase tracking-[0.06em] text-accent-700">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {t('eyebrow')}
        </p>
        <h1 className="text-large-title font-bold tracking-tight text-brand-900">{data.title}</h1>
        <p className="mt-2 text-body leading-relaxed text-slate-600">{data.subtitle}</p>
        <p className="mt-3 inline-flex rounded-full bg-fill-tertiary px-3 py-1 text-footnote font-medium text-slate-600">
          {t('updated', { date: updated })}
        </p>
      </header>

      {/* ── Mundarija ──────────────────────────────────────────────── */}
      <nav aria-label={t('toc')} className="mt-6 rounded-ios-2xl bg-white p-5 shadow-card md:p-6">
        <h2 className="text-footnote font-semibold uppercase tracking-[0.06em] text-slate-500">
          {t('toc')}
        </h2>
        <ol className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {sections.map(([key, section], i) => (
            <li key={key} className="flex gap-2 text-subhead">
              {/* `dir="ltr"` — izolyatsiya: RTL'da «1.» nuqtasi raqamdan
                  oldinga o'tib «.1» bo'lib ko'rinmasligi uchun */}
              <span
                dir="ltr"
                translate="no"
                className="w-5 shrink-0 text-end tabular-nums text-slate-400"
              >
                {i + 1}.
              </span>
              <a href={`#${key}`} className="hv-link text-accent-700">
                {section.h}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── Hujjat tanasi ──────────────────────────────────────────── */}
      <div className="mt-5 rounded-ios-2xl bg-white p-5 shadow-card md:p-8">
        <p className="text-body leading-relaxed text-slate-600">{data.intro}</p>

        {sections.map(([key, section], i) => (
          <section key={key} id={key} className="mt-8 scroll-mt-24 first:mt-8">
            <h2 className="text-title-3 font-semibold tracking-tight text-brand-900">
              <span dir="ltr" translate="no" className="inline-block text-slate-400">
                {i + 1}.
              </span>{' '}
              {section.h}
            </h2>

            {section.p
              ?.split('\n\n')
              .map((paragraph, pi) => (
                <p key={pi} className="mt-3 text-body leading-relaxed text-slate-600">
                  {paragraph}
                </p>
              ))}

            {section.items && (
              <ul className="mt-3 space-y-2">
                {Object.entries(section.items).map(([itemKey, text]) => (
                  <li key={itemKey} className="flex gap-2.5 text-body leading-relaxed text-slate-600">
                    <span
                      aria-hidden
                      className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500"
                    />
                    <span className="min-w-0">{text}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* ── Bog'lanish ─────────────────────────────────────────────── */}
      <aside className="mt-5 rounded-ios-2xl bg-white p-5 shadow-card md:p-6">
        <h2 className="text-callout font-semibold text-brand-900">{t('contact.title')}</h2>
        <p className="mt-1.5 text-subhead leading-relaxed text-slate-600">{t('contact.text')}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <a
            href={SITE.contact.mailto}
            className="hv-link inline-flex min-h-[40px] items-center gap-2 text-subhead font-medium text-accent-700"
          >
            <Mail className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span translate="no">{SITE.contact.email}</span>
          </a>
          <a
            href={SITE.contact.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="hv-link inline-flex min-h-[40px] items-center gap-2 text-subhead font-medium text-accent-700"
          >
            <PaperPlane className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span>{SITE.contact.telegramLabel}</span>
          </a>
        </div>
      </aside>
    </article>
  );
}
