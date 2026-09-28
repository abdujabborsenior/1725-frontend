'use client';

import { useRef, type KeyboardEvent, type ClipboardEvent } from 'react';
import { cn } from '@/lib/utils';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
  /** Ekran o'quvchi uchun guruh nomi ("6 xonali kod") */
  ariaLabel?: string;
  /** Birinchi katak ochilganda fokus olsinmi */
  autoFocus?: boolean;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  ariaLabel,
  autoFocus,
}: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = value.split('').concat(Array(length).fill('')).slice(0, length);

  function handleChange(index: number, char: string) {
    if (!/^\d*$/.test(char)) return;
    const next = [...digits];
    next[index] = char.slice(-1);
    onChange(next.join(''));
    if (char && index < length - 1) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) refs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < length - 1) refs.current[index + 1]?.focus();
  }

  function handlePaste(e: ClipboardEvent) {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(text.padEnd(length, '').slice(0, length));
    const focusIdx = Math.min(text.length, length - 1);
    refs.current[focusIdx]?.focus();
  }

  // Kataklar SUYUQ: tor ekranda (360px sheet ichida ~320px) 6×48+5×12=348px
  // sig'masdi — endi har katak teng ulush oladi, lekin 48px dan oshmaydi.
  return (
    // Kod raqamlari HAR DOIM chapdan o'ngga (RTL maketda ham) — bot xabaridagi
    // va SMS'dagi kod shunday o'qiladi; aks holda arabcha interfeysda kiritilgan
    // raqamlar teskari tartibda ko'rinardi, strelka navigatsiyasi ham teskari.
    <div
      dir="ltr"
      role="group"
      aria-label={ariaLabel}
      className="flex w-full max-w-[22rem] items-center justify-center gap-2 sm:gap-3"
    >
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && i === 0}
          aria-label={`${i + 1}/${length}`}
          maxLength={1}
          value={d}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            // iOS kod maydoni — kvadratga yaqin, yumaloq, yirik raqam
            'h-14 w-full min-w-0 max-w-12 flex-1 rounded-ios-md border bg-white text-center text-title-2 font-semibold tabular-nums',
            'transition-[border-color,box-shadow,background-color] duration-150 ease-ios focus:outline-none',
            error
              ? 'border-rose-400 text-rose-600 focus:border-rose-500 focus:shadow-[0_0_0_4px_rgba(255,59,48,0.16)]'
              : 'border-slate-200 text-brand-900 focus:border-accent-500 focus:shadow-[0_0_0_4px_rgba(0,122,255,0.18)]',
            d && !error && 'border-accent-500 bg-accent-50 text-accent-700',
          )}
        />
      ))}
    </div>
  );
}
