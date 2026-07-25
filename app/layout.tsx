import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Space_Mono } from 'next/font/google'
import './globals.css'

const heading = Barlow_Condensed({ subsets: ['latin'], variable: '--font-heading', weight: ['600', '700', '800', '900'] })
const mono = Space_Mono({ subsets: ['latin'], variable: '--font-code', weight: ['400', '700'] })

export const metadata: Metadata = {
  title: '𝕮𝖆𝖙𝖆𝖈𝖑𝖎𝖘𝖒 — Platform Fighter',
  description: 'Combatti in 𝕮𝖆𝖙𝖆𝖈𝖑𝖎𝖘𝖒, un platform fighter arcade originale per uno o due giocatori locali.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#111318',
  userScalable: false,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it" className={`bg-background ${heading.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
