import './QuantityStepper.css'

interface QuantityStepperProps {
  value: number
  min: number
  max: number
  /** Accessible item name, e.g. "Wyze Cam v4, White". */
  label: string
  size?: 'card' | 'review'
  onChange: (next: number) => void
}

export function QuantityStepper({ value, min, max, label, size = 'card', onChange }: QuantityStepperProps) {
  const canDecrement = value > min
  const canIncrement = value < max

  return (
    <div className={`stepper stepper--${size}`} role="group" aria-label={`Quantity for ${label}`}>
      <button
        type="button"
        className="stepper__button"
        aria-label={`Decrease quantity of ${label}`}
        disabled={!canDecrement}
        onClick={() => onChange(value - 1)}
      >
        <img src="/figma/icons/minus.svg" alt="" width={8} height={10} />
      </button>
      <output className="stepper__value" aria-live="polite" aria-label={`${label} quantity`}>
        {value}
      </output>
      <button
        type="button"
        className="stepper__button"
        aria-label={`Increase quantity of ${label}`}
        disabled={!canIncrement}
        onClick={() => onChange(value + 1)}
      >
        <img src="/figma/icons/plus.svg" alt="" width={8} height={8} />
      </button>
    </div>
  )
}
