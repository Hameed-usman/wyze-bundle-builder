'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { createBundleReducer, createInitialState, type BundleAction } from '../domain/bundle'
import { loadBundle, saveBundle } from '../domain/persistence'
import type { BundleState, Catalog } from '../domain/types'

export type StatusMessage = { id: number; text: string } | null

interface BundleContextValue {
  catalog: Catalog
  state: BundleState
  dispatch: (action: BundleAction) => void
  save: () => void
  status: StatusMessage
  announce: (text: string) => void
}

const BundleContext = createContext<BundleContextValue | null>(null)

export function BundleProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  const reducer = useMemo(() => createBundleReducer(catalog), [catalog])
  const [state, dispatch] = useReducer(reducer, catalog, createInitialState)
  const [status, setStatus] = useState<StatusMessage>(null)

  const announce = useCallback((text: string) => {
    setStatus((prev) => ({ id: (prev?.id ?? 0) + 1, text }))
  }, [])

  // The server render uses the seeded bundle; a saved bundle lives in
  // localStorage, so it can only be restored after hydration.
  useEffect(() => {
    const seeded = createInitialState(catalog)
    const saved = loadBundle(catalog, { active: seeded.active, quantities: seeded.quantities })
    if (!saved) return
    dispatch({ type: 'restore', state: saved })
    announce('Welcome back! We restored your saved system.')
  }, [catalog, announce])

  const save = useCallback(() => {
    const ok = saveBundle(state)
    announce(ok ? 'Your system has been saved on this device.' : 'We couldn’t save your system on this device.')
  }, [state, announce])

  const value = useMemo(
    () => ({ catalog, state, dispatch, save, status, announce }),
    [catalog, state, save, status, announce],
  )

  return <BundleContext.Provider value={value}>{children}</BundleContext.Provider>
}

export function useBundle(): BundleContextValue {
  const ctx = useContext(BundleContext)
  if (!ctx) throw new Error('useBundle must be used inside <BundleProvider>')
  return ctx
}
