import type { BundleState, Catalog, LineKey, Product, StepId, Variant } from './types'

export function lineKey(productId: string, variantId?: string): LineKey {
  return variantId ? `${productId}:${variantId}` : productId
}

export function parseLineKey(key: LineKey): { productId: string; variantId?: string } {
  const [productId = '', variantId] = key.split(':')
  return variantId ? { productId, variantId } : { productId }
}

export function minQuantity(product: Product): number {
  return product.minQuantity ?? 0
}

export function maxQuantity(product: Product): number {
  return product.maxQuantity ?? 99
}

export function clampQuantity(product: Product, quantity: number): number {
  if (!Number.isFinite(quantity)) return minQuantity(product)
  return Math.min(maxQuantity(product), Math.max(minQuantity(product), Math.trunc(quantity)))
}

export function findVariant(product: Product, variantId: string | undefined): Variant | undefined {
  return product.variants?.find((v) => v.id === variantId)
}

/** Resolves a line key to its product and variant, or null if it does not match the catalog. */
export function resolveLineKey(
  catalog: Catalog,
  key: LineKey,
): { product: Product; variant?: Variant } | null {
  const { productId, variantId } = parseLineKey(key)
  const product = catalog.products.find((p) => p.id === productId)
  if (!product) return null
  const hasVariants = Boolean(product.variants?.length)
  if (hasVariants !== Boolean(variantId)) return null
  if (!variantId) return { product }
  const variant = findVariant(product, variantId)
  return variant ? { product, variant } : null
}

export function createInitialState(catalog: Catalog): BundleState {
  const active: Record<string, string> = {}
  for (const product of catalog.products) {
    const first = product.variants?.[0]
    if (first) active[product.id] = first.id
  }
  const quantities: Record<LineKey, number> = {}
  for (const [key, qty] of Object.entries(catalog.initialSelection.quantities)) {
    const resolved = resolveLineKey(catalog, key)
    if (!resolved) continue
    const clamped = clampQuantity(resolved.product, qty)
    if (clamped > 0) quantities[key] = clamped
  }
  return { openStep: catalog.steps[0]?.id ?? null, active, quantities }
}

export type BundleAction =
  | { type: 'toggleStep'; stepId: StepId }
  | { type: 'openStep'; stepId: StepId }
  | { type: 'selectVariant'; productId: string; variantId: string }
  | { type: 'setQuantity'; key: LineKey; quantity: number }
  | { type: 'restore'; state: Pick<BundleState, 'active' | 'quantities'> }

export function createBundleReducer(catalog: Catalog) {
  return function bundleReducer(state: BundleState, action: BundleAction): BundleState {
    switch (action.type) {
      case 'toggleStep':
        return { ...state, openStep: state.openStep === action.stepId ? null : action.stepId }
      case 'openStep':
        return state.openStep === action.stepId ? state : { ...state, openStep: action.stepId }
      case 'selectVariant': {
        const product = catalog.products.find((p) => p.id === action.productId)
        if (!product || !findVariant(product, action.variantId)) return state
        if (state.active[action.productId] === action.variantId) return state
        return { ...state, active: { ...state.active, [action.productId]: action.variantId } }
      }
      case 'setQuantity': {
        const resolved = resolveLineKey(catalog, action.key)
        if (!resolved) return state
        const next = clampQuantity(resolved.product, action.quantity)
        const current = state.quantities[action.key] ?? 0
        if (next === current) return state
        const quantities = { ...state.quantities }
        if (next > 0) quantities[action.key] = next
        else delete quantities[action.key]
        return { ...state, quantities }
      }
      case 'restore':
        return { ...state, active: action.state.active, quantities: action.state.quantities }
    }
  }
}
