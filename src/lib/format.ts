const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
const relativeFormatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
const numberFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** Parses yyyy-mm-dd as a local date (avoids the UTC off-by-one). */
function parseDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value)
}

export function formatDate(value: string | undefined): string {
  if (!value) return '—'
  const date = parseDate(value)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date).replace(/\./g, '')
}

export function getYear(value: string | undefined): number | undefined {
  if (!value) return undefined
  const year = parseDate(value).getFullYear()
  return Number.isNaN(year) ? undefined : year
}

export function formatHours(hours: number | undefined): string {
  return hours === undefined || hours === null ? '—' : `${numberFormatter.format(hours)} h`
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatList(items: string[], fallback = '—'): string {
  return items.length ? items.join(', ') : fallback
}

export function formatRelative(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit)
  }
  return 'agora'
}

const ROMAN: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

/** 2026 → MMXXVI, as used on the Falha "Promessas" artwork. */
export function toRoman(value: number): string {
  let rest = Math.floor(value)
  let out = ''
  for (const [n, symbol] of ROMAN) {
    while (rest >= n) {
      out += symbol
      rest -= n
    }
  }
  return out
}

export function todayISO(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}
