import { useMemo } from 'react'
import { maxQuantity, minQuantity } from '../domain/bundle'
import { formatCents } from '../domain/money'
import { groupLinesByCategory, reviewLineName, reviewLines, totals } from '../domain/selectors'
import type { Category, ReviewLine } from '../domain/types'
import { useBundle } from '../state/BundleContext'
import { QuantityStepper } from './QuantityStepper'
import './ReviewPanel.css'

const CATEGORY_LABEL: Record<Category, string> = {
  cameras: 'Cameras',
  sensors: 'Sensors',
  accessories: 'Accessories',
  plan: 'Plan',
}

function lineImage(line: ReviewLine): string {
  const { product, variant } = line
  if (!variant) return product.image
  if (variant.image) return variant.image
  return product.variants?.[0]?.id === variant.id ? product.image : variant.swatch
}

function LinePrice({ cents, compareCents, suffix = '' }: { cents: number; compareCents: number; suffix?: string }) {
  const onSale = compareCents > cents
  return (
    <p className="review-line__price">
      {onSale && (
        <s className="review-line__compare">
          <span className="sr-only">Regular price </span>
          {`${formatCents(compareCents)}${suffix}`}
        </s>
      )}
      <span className="review-line__now">
        {onSale && <span className="sr-only">Your price </span>}
        {cents === 0 ? 'FREE' : `${formatCents(cents)}${suffix}`}
      </span>
    </p>
  )
}

function ProductLine({ line, allLines }: { line: ReviewLine; allLines: ReviewLine[] }) {
  const { dispatch } = useBundle()
  const name = reviewLineName(line, allLines)
  return (
    <li className="review-line">
      <img className="review-line__thumb" src={lineImage(line)} alt="" width={41} height={41} />
      <span className="review-line__name">{name}</span>
      <QuantityStepper
        size="review"
        value={line.quantity}
        min={minQuantity(line.product)}
        max={maxQuantity(line.product)}
        label={name}
        onChange={(next) => dispatch({ type: 'setQuantity', key: line.key, quantity: next })}
      />
      <LinePrice cents={line.totalCents} compareCents={line.compareAtTotalCents} />
    </li>
  )
}

function PlanLine({ line }: { line: ReviewLine }) {
  const [brand, ...rest] = line.product.name.split(' ')
  return (
    <li className="review-line review-line--plan">
      <span className="review-line__plan-name">
        <img src="/figma/icons/cam-unlimited-shield.svg" alt="" width={20} height={24} />
        <span>
          {brand} <span className="review-line__plan-accent">{rest.join(' ')}</span>
        </span>
      </span>
      <LinePrice
        cents={line.totalCents}
        compareCents={line.compareAtTotalCents}
        suffix={line.product.priceSuffix}
      />
    </li>
  )
}

export function ReviewPanel() {
  const { state, catalog, save, status, announce } = useBundle()
  const lines = useMemo(() => reviewLines(state, catalog), [state, catalog])
  const groups = useMemo(() => groupLinesByCategory(lines), [lines])
  const sums = useMemo(() => totals(lines), [lines])
  const { shipping, financing, guaranteeBadge, guarantee } = catalog.review
  const isEmpty = lines.length === 0

  function handleCheckout() {
    announce(`Checkout confirmed: ${formatCents(sums.totalCents)} (${lines.length} ${lines.length === 1 ? 'item' : 'items'}).`)
  }

  return (
    <aside className="review" aria-labelledby="review-title">
      <p className="review__eyebrow">Review</p>
      <div className="review__inner">
        <header className="review__intro">
          <h2 id="review-title" className="review__title">
            Your security system
          </h2>
          <p className="review__lede">
            Review your personalized protection system designed to keep what matters most safe.
          </p>
        </header>

        <div className="review__summary">
          <div className="review__lines">
            {isEmpty && (
              <p className="review__empty">Your system is empty. Add a camera or sensor to get started.</p>
            )}
            {groups.map((group) => (
              <section key={group.category} className="review__group" aria-label={CATEGORY_LABEL[group.category]}>
                <h3 className="review__category">{CATEGORY_LABEL[group.category]}</h3>
                <ul className="review__list">
                  {group.lines.map((line) =>
                    group.category === 'plan' ? (
                      <PlanLine key={line.key} line={line} />
                    ) : (
                      <ProductLine key={line.key} line={line} allLines={lines} />
                    ),
                  )}
                </ul>
              </section>
            ))}

            <div className="review__group review__group--shipping">
              <ul className="review__list">
                <li className="review-line">
                  <span className="review-line__thumb review-line__thumb--icon">
                    <img src="/figma/icons/fast-shipping.svg" alt="" width={29} height={29} />
                  </span>
                  <span className="review-line__name">{shipping.label}</span>
                  <p className="review-line__price">
                    <s className="review-line__compare">
                      <span className="sr-only">Regular price </span>
                      {shipping.compareAt}
                    </s>
                    <span className="review-line__now">{shipping.value}</span>
                  </p>
                </li>
              </ul>
            </div>
          </div>

          <div className="review__checkout">
            <div className="review__totals">
              <img
                className="review__badge"
                src={guaranteeBadge.image}
                alt={guaranteeBadge.alt}
                width={78}
                height={78}
              />
              <div className="review__guarantee">
                <p className="review__guarantee-title">{guarantee.title}</p>
                <p className="review__guarantee-body">{guarantee.body}</p>
              </div>
              <div className="review__total-block">
                <p className="review__financing">{financing}</p>
                <p className="review__total" aria-live="polite" aria-atomic="true">
                  {sums.savingsCents > 0 && (
                    <s className="review__total-compare">
                      <span className="sr-only">Regular total </span>
                      {formatCents(sums.compareAtTotalCents)}
                    </s>
                  )}
                  <span className="review__total-now">
                    <span className="sr-only">Total </span>
                    {formatCents(sums.totalCents)}
                  </span>
                </p>
              </div>
            </div>

            {sums.savingsCents > 0 && (
              <p className="review__savings">
                {`Congrats! You’re saving ${formatCents(sums.savingsCents)} on your security bundle!`}
              </p>
            )}

            <button type="button" className="review__cta" disabled={isEmpty} onClick={handleCheckout}>
              Checkout
            </button>
            <button type="button" className="review__save" onClick={save}>
              Save my system for later
            </button>
            <p className="review__status" role="status" key={status?.id}>
              {status?.text}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
