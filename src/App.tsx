'use client'

import { catalog } from './data/catalog'
import { ReviewPanel } from './components/ReviewPanel'
import { StepSection } from './components/StepSection'
import { BundleProvider } from './state/BundleContext'
import './App.css'

export function App() {
  const { steps } = catalog
  return (
    <BundleProvider catalog={catalog}>
      <main className="layout">
        <h1 className="layout__title">Let&apos;s get started!</h1>
        <div className="layout__builder">
          {steps.map((step, index) => (
            <StepSection key={step.id} step={step} index={index} total={steps.length} nextStep={steps[index + 1]} />
          ))}
        </div>
        <div className="layout__review">
          <ReviewPanel />
        </div>
      </main>
    </BundleProvider>
  )
}
