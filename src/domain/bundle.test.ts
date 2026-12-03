import { describe, expect, it } from 'vitest'
import { catalog } from '../data/catalog'
import { createBundleReducer, createInitialState, type BundleAction } from './bundle'
import { formatCents } from './money'
import { loadBundle, parseStoredBundle, saveBundle, STORAGE_KEY } from './persistence'
import {
  activeLineKey,
  quantityOf,
  reviewLineName,
  reviewLines,
  selectedProductCount,
  totals,
} from './selectors'
import type { BundleState } from './types'

const reducer = createBundleReducer(catalog)
const run = (state: BundleState, ...actions: BundleAction[]) => actions.reduce(reducer, state)
const product = (id: string) => catalog.products.find((p) => p.id === id)!
const step = (id: string) => catalog.steps.find((s) => s.id === id)!

describe('seeded state', () => {
  it('reproduces the Figma totals exactly on first load', () => {
    const state = createInitialState(catalog)
    const t = totals(reviewLines(state, catalog))
    expect(formatCents(t.totalCents)).toBe('$187.89')
    expect(formatCents(t.compareAtTotalCents)).toBe('$238.81')
    expect(formatCents(t.savingsCents)).toBe('$50.92')
  })

  it('reproduces every Figma review line price', () => {
    const lines = reviewLines(createInitialState(catalog), catalog)
    const rows = lines.map((l) => [
      reviewLineName(l, lines),
      l.quantity,
      formatCents(l.compareAtTotalCents),
      formatCents(l.totalCents),
    ])
    expect(rows).toEqual([
      ['Wyze Cam v4', 1, '$35.98', '$27.98'],
      ['Wyze Cam Pan v3', 2, '$57.98', '$47.98'],
      ['Cam Unlimited', 1, '$12.99', '$9.99'],
      ['Wyze Sense Motion Sensor', 2, '$59.98', '$59.98'],
      ['Wyze Sense Hub (Required)', 1, '$29.92', '$0.00'],
      ['Wyze MicroSD Card (256GB)', 2, '$41.96', '$41.96'],
    ])
  })

  it('opens step 1 and matches the Figma selected counts', () => {
    const state = createInitialState(catalog)
    expect(state.openStep).toBe('cameras')
    expect(selectedProductCount(state, step('cameras'))).toBe(2)
    expect(selectedProductCount(state, step('plan'))).toBe(1)
    expect(selectedProductCount(state, step('sensors'))).toBe(2)
    expect(selectedProductCount(state, step('protection'))).toBe(1)
  })
})

describe('variant quantities', () => {
  it('keeps each variant quantity independent when switching variants', () => {
    const cam = product('wyze-cam-v4')
    const state = run(
      createInitialState(catalog),
      { type: 'selectVariant', productId: cam.id, variantId: 'black' },
      { type: 'setQuantity', key: 'wyze-cam-v4:black', quantity: 3 },
    )
    expect(activeLineKey(state, cam)).toBe('wyze-cam-v4:black')
    expect(quantityOf(state, 'wyze-cam-v4:black')).toBe(3)
    expect(quantityOf(state, 'wyze-cam-v4:white')).toBe(1)

    const back = reducer(state, { type: 'selectVariant', productId: cam.id, variantId: 'white' })
    expect(activeLineKey(back, cam)).toBe('wyze-cam-v4:white')
    expect(quantityOf(back, 'wyze-cam-v4:white')).toBe(1)
    expect(quantityOf(back, 'wyze-cam-v4:black')).toBe(3)
  })

  it('lists each variant as its own review line, labelled by variant', () => {
    const state = run(createInitialState(catalog), {
      type: 'setQuantity',
      key: 'wyze-cam-v4:black',
      quantity: 2,
    })
    const lines = reviewLines(state, catalog).filter((l) => l.product.id === 'wyze-cam-v4')
    expect(lines.map((l) => reviewLineName(l, lines))).toEqual([
      'Wyze Cam v4 – White',
      'Wyze Cam v4 – Black',
    ])
    expect(lines.map((l) => l.totalCents)).toEqual([2798, 5596])
  })

  it('counts distinct products, not variants or quantities', () => {
    const state = run(createInitialState(catalog), {
      type: 'setQuantity',
      key: 'wyze-cam-v4:black',
      quantity: 5,
    })
    expect(selectedProductCount(state, step('cameras'))).toBe(2)
  })

  it('ignores unknown variants and mismatched keys', () => {
    const initial = createInitialState(catalog)
    expect(reducer(initial, { type: 'selectVariant', productId: 'wyze-cam-v4', variantId: 'red' })).toBe(initial)
    expect(reducer(initial, { type: 'setQuantity', key: 'wyze-cam-v4', quantity: 1 })).toBe(initial)
    expect(reducer(initial, { type: 'setQuantity', key: 'nope', quantity: 1 })).toBe(initial)
  })
})

describe('quantity limits', () => {
  it('never goes below zero and removes empty lines', () => {
    const state = run(createInitialState(catalog), { type: 'setQuantity', key: 'wyze-cam-v4:white', quantity: -4 })
    expect('wyze-cam-v4:white' in state.quantities).toBe(false)
  })

  it('keeps the required hub at exactly one', () => {
    const initial = createInitialState(catalog)
    expect(reducer(initial, { type: 'setQuantity', key: 'wyze-sense-hub', quantity: 0 })).toBe(initial)
    expect(reducer(initial, { type: 'setQuantity', key: 'wyze-sense-hub', quantity: 2 })).toBe(initial)
  })

  it('limits the plan to one', () => {
    const state = run(createInitialState(catalog), { type: 'setQuantity', key: 'cam-unlimited', quantity: 3 })
    expect(quantityOf(state, 'cam-unlimited')).toBe(1)
  })

  it('recalculates totals immediately', () => {
    const state = run(createInitialState(catalog), { type: 'setQuantity', key: 'wyze-duo-cam-doorbell', quantity: 1 })
    expect(formatCents(totals(reviewLines(state, catalog)).totalCents)).toBe('$257.87')
  })
})

describe('accordion', () => {
  it('keeps one step open at a time and can collapse it', () => {
    const initial = createInitialState(catalog)
    const plan = reducer(initial, { type: 'openStep', stepId: 'plan' })
    expect(plan.openStep).toBe('plan')
    expect(reducer(plan, { type: 'toggleStep', stepId: 'plan' }).openStep).toBeNull()
    expect(reducer(plan, { type: 'toggleStep', stepId: 'cameras' }).openStep).toBe('cameras')
  })
})

describe('persistence', () => {
  const fallback = () => {
    const { active, quantities } = createInitialState(catalog)
    return { active, quantities }
  }

  it('round-trips active variants and every variant quantity', () => {
    const state = run(
      createInitialState(catalog),
      { type: 'selectVariant', productId: 'wyze-cam-v4', variantId: 'black' },
      { type: 'setQuantity', key: 'wyze-cam-v4:black', quantity: 2 },
    )
    expect(saveBundle(state)).toBe(true)
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)).toEqual({
      v: 1,
      active: state.active,
      quantities: state.quantities,
    })
    expect(loadBundle(catalog, fallback())).toEqual({ active: state.active, quantities: state.quantities })
  })

  it('returns null for a clean visit, invalid JSON and outdated versions', () => {
    expect(loadBundle(catalog, fallback())).toBeNull()
    window.localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadBundle(catalog, fallback())).toBeNull()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 0, active: {}, quantities: {} }))
    expect(loadBundle(catalog, fallback())).toBeNull()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([1, 2]))
    expect(loadBundle(catalog, fallback())).toBeNull()
  })

  it('drops unknown ids and clamps invalid quantities', () => {
    const restored = parseStoredBundle(
      {
        v: 1,
        active: { 'wyze-cam-v4': 'purple', 'wyze-cam-pan-v3': 'black', ghost: 'x' },
        quantities: {
          'wyze-cam-v4:white': 2.7,
          'wyze-cam-v4:purple': 1,
          'wyze-cam-v4': 1,
          'cam-unlimited': 9,
          'wyze-sense-motion-sensor': '3',
          ghost: 1,
        },
      },
      catalog,
      fallback(),
    )
    expect(restored).toEqual({
      active: {
        'wyze-cam-v4': 'white',
        'wyze-cam-pan-v3': 'black',
        'wyze-cam-floodlight-v2': 'white',
        'wyze-battery-cam-pro': 'white',
      },
      quantities: { 'wyze-cam-v4:white': 2, 'cam-unlimited': 1, 'wyze-sense-hub': 1 },
    })
  })
})
