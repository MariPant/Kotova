/** 2.2261 -> "2.23 EUR" */
export function formatCurrency(amount: number, currency = 'EUR'): string {
  return `${amount.toFixed(2)} ${currency}`
}

/** 4.236 -> "4.2 km" */
export function formatKm(km: number): string {
  return `${km.toFixed(1)} km`
}

/** 37.5 -> "37.5 h", 8 -> "8 h" */
export function formatHours(hours: number): string {
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`
}

/** 1 -> "1 shift", 3 -> "3 shifts" */
export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}
