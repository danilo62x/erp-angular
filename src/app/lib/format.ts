import type { EntryType } from '@app/data/types'

const LOCALE_MAP: Record<string, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
}

/**
 * Format a money value. This is a BUSINESS finance ERP — all figures are BRL
 * regardless of the active UI language (only the locale separators change).
 */
export function formatCurrency(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Compact money for chart axes / KPIs, e.g. R$ 184,3 mil. */
export function formatCompactCurrency(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

/**
 * Signed amount for an entry: receita shows "+", despesa shows "−".
 * The stored amount is always positive; the sign comes from the type.
 */
export function formatSigned(amount: number, type: EntryType, lang = 'pt-BR'): string {
  const sign = type === 'receita' ? '+ ' : '− '
  return sign + formatCurrency(Math.abs(amount), lang)
}

/** Net value with explicit +/- based on the number's own sign. */
export function formatNet(value: number, lang = 'pt-BR'): string {
  const sign = value > 0 ? '+ ' : value < 0 ? '− ' : ''
  return sign + formatCurrency(Math.abs(value), lang)
}

/** Percent with sign, e.g. +2.4% / −1.1%. */
export function formatPercent(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    Math.abs(value)
  )
  return `${sign}${n}%`
}

/** Tailwind text color class for an entry type (receita green / despesa red). */
export function amountColor(type: EntryType): string {
  return type === 'receita'
    ? 'text-success-600 dark:text-success-500'
    : 'text-error-600 dark:text-error-500'
}

/** Tailwind text color class for a delta (green up / red down / muted flat). */
export function deltaColor(value: number): string {
  if (value > 0) return 'text-success-600 dark:text-success-500'
  if (value < 0) return 'text-error-600 dark:text-error-500'
  return 'text-muted'
}

/** Locale-aware date. */
export function formatDate(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso))
}

/** Short month + year label, e.g. "mai/26". */
export function formatMonth(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' }).format(new Date(iso))
}

/** Days between now and an ISO date (negative = overdue). */
export function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now()
  return Math.round(ms / 86400000)
}
