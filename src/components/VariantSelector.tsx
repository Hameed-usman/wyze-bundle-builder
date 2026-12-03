import { useRef, type KeyboardEvent } from 'react'
import type { Variant } from '../domain/types'
import './VariantSelector.css'

interface VariantSelectorProps {
  productName: string
  variants: Variant[]
  activeId: string
  /** Quantity already chosen per variant id, announced to screen readers. */
  quantities: Record<string, number>
  onSelect: (variantId: string) => void
}

/** A radio group: one active variant, arrow keys move between options. */
export function VariantSelector({ productName, variants, activeId, quantities, onSelect }: VariantSelectorProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
    let nextIndex: number | null = null
    if (event.key in keys) nextIndex = (index + keys[event.key]! + variants.length) % variants.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = variants.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const next = variants[nextIndex]
    if (!next) return
    onSelect(next.id)
    refs.current[nextIndex]?.focus()
  }

  return (
    <div className="variants" role="radiogroup" aria-label={`${productName} color`}>
      {variants.map((variant, index) => {
        const checked = variant.id === activeId
        const qty = quantities[variant.id] ?? 0
        return (
          <button
            key={variant.id}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className="variants__option"
            onClick={() => onSelect(variant.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <img className="variants__swatch" src={variant.swatch} alt="" width={22} height={22} />
            <span>{variant.label}</span>
            {qty > 0 && <span className="sr-only">{`, ${qty} in your system`}</span>}
          </button>
        )
      })}
    </div>
  )
}
