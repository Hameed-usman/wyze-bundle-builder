const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Formats integer cents, e.g. 2798 -> "$27.98". */
export function formatCents(cents: number): string {
  return formatter.format(cents / 100)
}
