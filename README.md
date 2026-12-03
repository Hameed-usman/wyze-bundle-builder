# Wyze Security Bundle Builder

Interactive 4-step security bundle builder with a live review panel, built with React, Next.js (App Router), and TypeScript.

## Prerequisites

- **Node.js** `>= 20.19`
- **npm** (bundled with Node.js)

## Setup & Run Instructions

Clone the repository, install dependencies, and start the development server:

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm run start
```

### Checks & Tests

```bash
npm run typecheck   # TypeScript check (tsc --noEmit)
npm run lint        # ESLint
npm test            # Vitest unit tests (src/domain/bundle.test.ts)
```

## Features Implemented

- **Data-Driven Catalog (`src/data/catalog.json`):** Steps, products, variants, pricing, compare-at pricing, badges, images, and initial seeded selection are loaded from structured JSON rather than hardcoded in components.
- **4-Step Accordion Builder (`src/components/StepSection.tsx`):**
  - Starts with Step 1 (*Choose your cameras*) expanded and Steps 2–4 collapsed.
  - Displays `"Step X of 4"` eyebrow, step icon, title, distinct selected-product count (`N selected`), up/down chevrons, and a `Next: ...` action button to advance through steps.
- **Independent Variant Tracking (`src/components/VariantSelector.tsx`, `src/domain/bundle.ts`):**
  - Products with color variants track quantities per `productId:variantId` key independently.
  - Switching a card's color updates the active image and binds the card's quantity stepper to that variant's count without modifying other variants.
  - Every variant with quantity `> 0` appears as its own line item in the review panel.
- **Synchronized Quantity Steppers (`src/components/QuantityStepper.tsx`):**
  - Steppers on product cards and review-panel rows share the same reducer state, keeping counts, selected card borders, step counters, and totals in sync.
- **Live Review Panel (`src/components/ReviewPanel.tsx`):**
  - Groups active items under *Cameras*, *Sensors*, *Accessories*, and *Plan*, alongside shipping, satisfaction guarantee badge, financing callout, total/compare-at prices, and total savings banner.
  - Includes a confirmation status message when clicking **Checkout**.
- **Client-Side Persistence (`src/domain/persistence.ts`):**
  - Clicking **Save my system for later** persists active variants and quantities to `localStorage` under a versioned payload (`v: 1`), validating and clamping restored data against the catalog on reload.
- **Responsive Layout (`src/App.css`, component stylesheets):**
  - Desktop (`>= 1200px`): 2-column layout with a sticky review panel.
  - Tablet (`768px–1199px`) and mobile (`< 768px`): stacked responsive layout.

## Project Structure

```text
app/                  Next.js App Router entry (layout, page, Urbanist font)
public/figma/         Product images, variant swatches, icons, and guarantee badge
src/
  App.tsx             Main builder + review layout
  components/         StepSection, ProductCard, VariantSelector, QuantityStepper, ReviewPanel
  data/               catalog.json and typed catalog accessors
  domain/             Pure state reducer, selectors, currency formatting, localStorage persistence, tests
  state/              BundleContext provider with post-hydration restore
  styles/             Design tokens and global styles
```

## Decisions & Tradeoffs

- **Local JSON catalog vs. backend API:** Product and step definitions live in `src/data/catalog.json` for fast, zero-config local execution and deterministic initial state matching the design (`$187.89` total / `$50.92` savings). Moving this behind a `/api/catalog` route would be straightforward since all data flows through `Catalog` types.
- **Post-hydration `localStorage` restoration:** `BundleProvider` initializes with the catalog's seeded state on first render to avoid SSR/client hydration mismatches in Next.js, then restores any saved bundle from `localStorage` inside `useEffect`.
- **Variant line naming:** In `reviewLineName`, a single selected default variant renders with just the product name (matching the Figma review summary), while non-default or multi-variant selections append the variant label (e.g., `Wyze Cam v4 – Black`) so each line stays unambiguous.
- **Prototype Checkout:** Clicking **Checkout** announces an inline confirmation summary rather than navigating to a payment flow, as checkout integration is outside the scope of this prototype.
- **Fonts:** Uses `next/font/google` (`Urbanist`) as a clean fallback alongside `'Gilroy'` in `--font-sans` (`next build` requires internet access once to fetch the Google font).
