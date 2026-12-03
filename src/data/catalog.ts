import raw from './catalog.json'
import type { Catalog, Product } from '../domain/types'

export const catalog = raw as Catalog

const productIndex = new Map<string, Product>(catalog.products.map((p) => [p.id, p]))

export function getProduct(id: string): Product | undefined {
  return productIndex.get(id)
}
