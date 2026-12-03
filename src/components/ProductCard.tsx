import { lineKey, maxQuantity, minQuantity } from '../domain/bundle'
import { formatCents } from '../domain/money'
import { activeLineKey, activeVariantId, productQuantity, quantityOf, unitPrices } from '../domain/selectors'
import type { Product } from '../domain/types'
import { useBundle } from '../state/BundleContext'
import { QuantityStepper } from './QuantityStepper'
import { VariantSelector } from './VariantSelector'
import './ProductCard.css'

export function ProductCard({ product }: { product: Product }) {
  const { state, dispatch } = useBundle()
  const variantId = activeVariantId(state, product)
  const variant = product.variants?.find((v) => v.id === variantId)
  const key = activeLineKey(state, product)
  const quantity = quantityOf(state, key)
  const selected = productQuantity(state, product.id) > 0
  const { unitCents, unitCompareAtCents } = unitPrices(product, variantId)
  const isDefaultVariant = !variant || product.variants?.[0]?.id === variant.id
  const image = variant?.image ?? (isDefaultVariant ? product.image : variant.swatch)
  const itemLabel = variant ? `${product.name}, ${variant.label}` : product.name
  const titleId = `product-${product.id}-title`
  const suffix = product.priceSuffix ?? ''

  const variantQuantities = Object.fromEntries(
    (product.variants ?? []).map((v) => [v.id, quantityOf(state, lineKey(product.id, v.id))]),
  )

  return (
    <article className="card" data-selected={selected} aria-labelledby={titleId}>
      <div className="card__media">
        <img src={image} alt={itemLabel} width={101} height={137} loading="lazy" />
        {product.badge && <span className="card__badge">{product.badge}</span>}
      </div>

      <div className="card__body">
        <div className="card__copy">
          <h3 id={titleId} className="card__title">
            {product.name}
          </h3>
          {product.description && (
            <p className="card__description">
              {product.description}{' '}
              {product.learnMoreUrl && (
                <a href={product.learnMoreUrl} target="_blank" rel="noreferrer">
                  Learn More<span className="sr-only">{` about ${product.name} (opens in a new tab)`}</span>
                </a>
              )}
            </p>
          )}
        </div>

        {product.variants && variantId && (
          <VariantSelector
            productName={product.name}
            variants={product.variants}
            activeId={variantId}
            quantities={variantQuantities}
            onSelect={(id) => dispatch({ type: 'selectVariant', productId: product.id, variantId: id })}
          />
        )}

        <div className="card__footer">
          <QuantityStepper
            value={quantity}
            min={minQuantity(product)}
            max={maxQuantity(product)}
            label={itemLabel}
            onChange={(next) => dispatch({ type: 'setQuantity', key, quantity: next })}
          />
          <p className="card__price">
            {unitCompareAtCents > unitCents && (
              <s className="card__compare">
                <span className="sr-only">Regular price </span>
                {formatCents(unitCompareAtCents)}
                {suffix}
              </s>
            )}
            <span className="card__now">
              {unitCompareAtCents > unitCents && <span className="sr-only">Sale price </span>}
              {unitCents === 0 ? 'FREE' : `${formatCents(unitCents)}${suffix}`}
            </span>
          </p>
        </div>
      </div>
    </article>
  )
}
