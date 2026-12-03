import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Urbanist } from 'next/font/google'
import '../src/styles/tokens.css'
import '../src/styles/global.css'

const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-urbanist',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Build your security system | Wyze Bundle Builder',
  description:
    'Build your Wyze security bundle: choose cameras, a plan, sensors and extra protection, and review your system with live pricing.',
}

export const viewport: Viewport = {
  themeColor: '#edf4ff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={urbanist.variable} style={{ backgroundColor: '#ffffff' }}>
      <body>{children}</body>
    </html>
  )
}
