import { clampQuantity, findVariant, resolveLineKey } from './bundle'
import type { BundleState, Catalog } from './types'

export const STORAGE_KEY = 'wyze-bundle-builder'
export const STORAGE_VERSION = 1

export interface StoredBundle {
  v: typeof STORAGE_VERSION
  active: Record<string, string>
  quantities: Record<string, number>
}

type SavedSelection = Pick<BundleState, 'active' | 'quantities'>

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Validates untrusted stored data against the catalog. Unknown products,
 * variants and invalid quantities are dropped; quantities are clamped to
 * product limits. Returns null for missing, malformed or outdated data.
 */
export function parseStoredBundle(
  raw: unknown,
  catalog: Catalog,
  fallback: SavedSelection,
): SavedSelection | null {
  if (!isRecord(raw) || raw.v !== STORAGE_VERSION) return null
  if (!isRecord(raw.active) || !isRecord(raw.quantities)) return null

  const active: Record<string, string> = { ...fallback.active }
  for (const [productId, variantId] of Object.entries(raw.active)) {
    const product = catalog.products.find((p) => p.id === productId)
    if (product && typeof variantId === 'string' && findVariant(product, variantId)) {
      active[productId] = variantId
    }
  }

  const quantities: Record<string, number> = {}
  for (const [key, qty] of Object.entries(raw.quantities)) {
    if (typeof qty !== 'number' || !Number.isFinite(qty)) continue
    const resolved = resolveLineKey(catalog, key)
    if (!resolved) continue
    const clamped = clampQuantity(resolved.product, qty)
    if (clamped > 0) quantities[key] = clamped
  }

  // Products with a minimum (e.g. the required hub) are restored to that minimum.
  for (const product of catalog.products) {
    const min = product.minQuantity ?? 0
    if (min > 0 && !product.variants?.length && !quantities[product.id]) quantities[product.id] = min
  }

  return { active, quantities }
}

export function loadBundle(catalog: Catalog, fallback: SavedSelection): SavedSelection | null {
  const storage = getStorage()
  if (!storage) return null
  try {
    const text = storage.getItem(STORAGE_KEY)
    if (text === null) return null
    return parseStoredBundle(JSON.parse(text), catalog, fallback)
  } catch {
    return null
  }
}

export function saveBundle(selection: SavedSelection): boolean {
  const storage = getStorage()
  if (!storage) return false
  const payload: StoredBundle = {
    v: STORAGE_VERSION,
    active: selection.active,
    quantities: selection.quantities,
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}
