export type StepId = 'cameras' | 'plan' | 'sensors' | 'protection'
export type Category = 'cameras' | 'sensors' | 'accessories' | 'plan'

export interface Variant {
  id: string
  label: string
  swatch: string
  /** Optional full-size image shown on the card while this variant is active. */
  image?: string
  /** Optional variant-specific unit price; falls back to the product price. */
  priceCents?: number
  compareAtCents?: number
}

export interface Product {
  id: string
  category: Category
  name: string
  description?: string
  learnMoreUrl?: string
  badge?: string
  image: string
  priceCents: number
  compareAtCents?: number
  priceSuffix?: string
  minQuantity?: number
  maxQuantity?: number
  variants?: Variant[]
}

export interface Step {
  id: StepId
  title: string
  icon: string
  nextLabel: string | null
  productIds: string[]
}

export interface ReviewStaticContent {
  shipping: { label: string; compareAt: string; value: string }
  financing: string
  guaranteeBadge: { image: string; alt: string }
  guarantee: { title: string; body: string }
}

export interface Catalog {
  currency: string
  steps: Step[]
  products: Product[]
  initialSelection: { quantities: Record<string, number> }
  review: ReviewStaticContent
}

/** `productId:variantId` for products with variants, `productId` otherwise. */
export type LineKey = string

export interface BundleState {
  openStep: StepId | null
  /** Active variant id per product (only for products with variants). */
  active: Record<string, string>
  /** Quantity per line key. Lines with quantity 0 are removed. */
  quantities: Record<LineKey, number>
}

export interface ReviewLine {
  key: LineKey
  product: Product
  variant?: Variant
  quantity: number
  unitCents: number
  unitCompareAtCents: number
  totalCents: number
  compareAtTotalCents: number
}
