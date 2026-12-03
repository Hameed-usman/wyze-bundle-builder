import { getProduct } from '../data/catalog'
import { selectedProductCount } from '../domain/selectors'
import type { Product, Step } from '../domain/types'
import { useBundle } from '../state/BundleContext'
import { ProductCard } from './ProductCard'
import './StepSection.css'

interface StepSectionProps {
  step: Step
  index: number
  total: number
  nextStep?: Step
}

export function StepSection({ step, index, total, nextStep }: StepSectionProps) {
  const { state, dispatch } = useBundle()
  const open = state.openStep === step.id
  const count = selectedProductCount(state, step)
  const products = step.productIds.map(getProduct).filter((p): p is Product => Boolean(p))
  const headerId = `step-${step.id}-header`
  const panelId = `step-${step.id}-panel`

  function goToNext() {
    if (!nextStep) return
    dispatch({ type: 'openStep', stepId: nextStep.id })
    requestAnimationFrame(() => {
      const target = document.getElementById(`step-${nextStep.id}-header`)
      target?.focus({ preventScroll: true })
      target?.closest('section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <section className="step" data-open={open} aria-labelledby={headerId}>
      <p className="step__eyebrow">{`Step ${index + 1} of ${total}`}</p>
      <div className="step__frame">
        <h2 className="step__heading">
          <button
            id={headerId}
            type="button"
            className="step__trigger"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => dispatch({ type: 'toggleStep', stepId: step.id })}
          >
            <img className="step__icon" src={step.icon} alt="" width={26} height={26} />
            <span className="step__title">{step.title}</span>
            <span className="step__meta">
              <span className="step__count" data-show={open}>{`${count} selected`}</span>
              <img
                className="step__caret"
                src={open ? '/figma/icons/chevron-up.svg' : '/figma/icons/chevron-down.svg'}
                alt=""
                width={12}
                height={12}
              />
            </span>
          </button>
        </h2>

        <div id={panelId} role="region" aria-labelledby={headerId} className="step__panel" hidden={!open}>
          <div className="step__grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {step.nextLabel && nextStep && (
            <button type="button" className="step__next" onClick={goToNext}>
              {step.nextLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
