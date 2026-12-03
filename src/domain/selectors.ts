import { lineKey, resolveLineKey } from './bundle'
import type { BundleState, Catalog, Category, Product, ReviewLine, Step } from './types'

export function activeVariantId(state: BundleState, product: Product): string | undefined {
  if (!product.variants?.length) return undefined
  return state.active[product.id] ?? product.variants[0]?.id
}

/** The line key the product card's stepper controls (the active variant's line). */
export function activeLineKey(state: BundleState, product: Product): string {
  return lineKey(product.id, activeVariantId(state, product))
}

export function quantityOf(state: BundleState, key: string): number {
  return state.quantities[key] ?? 0
}

/** Total quantity of a product across all of its variants. */
export function productQuantity(state: BundleState, productId: string): number {
  let total = 0
  for (const [key, qty] of Object.entries(state.quantities)) {
    if (key === productId || key.startsWith(`${productId}:`)) total += qty
  }
  return total
}

/**
 * Number of distinct products with any quantity in a step.
 * Two variants of the same product count once.
 */
export function selectedProductCount(state: BundleState, step: Step): number {
  return step.productIds.filter((id) => productQuantity(state, id) > 0).length
}

export function unitPrices(product: Product, variantId?: string) {
  const variant = product.variants?.find((v) => v.id === variantId)
  const unitCents = variant?.priceCents ?? product.priceCents
  const unitCompareAtCents = variant?.compareAtCents ?? product.compareAtCents ?? unitCents
  return { unitCents, unitCompareAtCents }
}

export const REVIEW_CATEGORY_ORDER: Category[] = ['cameras', 'sensors', 'accessories', 'plan']

/** Every line with quantity > 0, in catalog order (product order, then variant order). */
export function reviewLines(state: BundleState, catalog: Catalog): ReviewLine[] {
  const order = new Map<string, number>()
  catalog.products.forEach((product, pIndex) => {
    if (product.variants?.length) {
      product.variants.forEach((v, vIndex) => order.set(lineKey(product.id, v.id), pIndex * 100 + vIndex))
    } else {
      order.set(product.id, pIndex * 100)
    }
  })

  const lines: ReviewLine[] = []
  for (const [key, quantity] of Object.entries(state.quantities)) {
    if (quantity <= 0) continue
    const resolved = resolveLineKey(catalog, key)
    if (!resolved) continue
    const { unitCents, unitCompareAtCents } = unitPrices(resolved.product, resolved.variant?.id)
    lines.push({
      key,
      product: resolved.product,
      variant: resolved.variant,
      quantity,
      unitCents,
      unitCompareAtCents,
      totalCents: unitCents * quantity,
      compareAtTotalCents: unitCompareAtCents * quantity,
    })
  }
  return lines.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0))
}

export function groupLinesByCategory(lines: ReviewLine[]): { category: Category; lines: ReviewLine[] }[] {
  return REVIEW_CATEGORY_ORDER.map((category) => ({
    category,
    lines: lines.filter((line) => line.product.category === category),
  })).filter((group) => group.lines.length > 0)
}

export interface Totals {
  totalCents: number
  compareAtTotalCents: number
  savingsCents: number
}

export function totals(lines: ReviewLine[]): Totals {
  let totalCents = 0
  let compareAtTotalCents = 0
  for (const line of lines) {
    totalCents += line.totalCents
    compareAtTotalCents += line.compareAtTotalCents
  }
  return { totalCents, compareAtTotalCents, savingsCents: compareAtTotalCents - totalCents }
}

/**
 * Label for a review line. The variant is appended when it is not the product's
 * default variant, or when several variants of the same product are in the cart,
 * so each line stays distinguishable while the seeded state reads exactly as in Figma.
 */
export function reviewLineName(line: ReviewLine, allLines: ReviewLine[]): string {
  const { product, variant } = line
  if (!variant) return product.name
  const isDefault = product.variants?.[0]?.id === variant.id
  const siblingCount = allLines.filter((l) => l.product.id === product.id).length
  return isDefault && siblingCount === 1 ? product.name : `${product.name} – ${variant.label}`
}
