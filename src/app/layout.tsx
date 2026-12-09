import type { Metadata, Viewport } from 'next'
import { Roboto } from 'next/font/google'
import { Suspense } from 'react'
import Header from '@/component/element/header'
import './globals.css'

// YouTube's font, downloaded at build time and served from this site (no request to Google from the phone).
const roboto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap', variable: '--font-roboto' })

export const metadata: Metadata = {
  title: { default: 'Asa YouTube', template: '%s · Asa YouTube' },
  // Private family app: keep every page out of Google and other search engines (robots.ts blocks crawling too).
  robots: { index: false, follow: false },
  description: 'Asa YouTube: only the videos you choose.',
  applicationName: 'Asa YouTube',
  appleWebApp: { capable: true, title: 'Asa YouTube', statusBarStyle: 'default' }
}

export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' } // dark: set by the theme script

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // suppressHydrationWarning: the script below sets data-theme on <html> before React loads.
    <html lang="en" className={`${roboto.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Light or dark before the first paint (no white flash): the saved choice, else the phone's setting. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("asa:theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;addEventListener("DOMContentLoaded",function(){var m=document.querySelector('meta[name="theme-color"]');m&&m.setAttribute("content",t==="dark"?"#0f0f0f":"#ffffff")})}catch(e){}`
          }}
        />
      </head>
      <body className="flex min-h-full flex-col pb-[env(safe-area-inset-bottom)]">
        <Suspense fallback={<div className="h-12 shrink-0 pt-[env(safe-area-inset-top)] box-content sm:h-14" />}>
          <Header />
        </Suspense>
        {children}
      </body>
    </html>
  )
}
