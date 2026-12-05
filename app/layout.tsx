import type React from "react"
import type { Metadata } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import UnderConstruction from "@/components/UnderConstruction"
import {
  SITE_URL,
  ARTIST_EN,
  ARTIST_UK,
  ARTIST_FULL_BRAND,
  ALL_DEFAULT_KEYWORDS,
  buildArtistPersonJsonLd,
} from "@/lib/seo"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${ARTIST_FULL_BRAND} | Contemporary Artist Portfolio`,
    template: `%s | ${ARTIST_FULL_BRAND}`,
  },
  description:
    "Official portfolio of Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя): handwoven tapestries, sculpture, painting, installations, exhibitions, and news. Офіційний сайт сучасної української художниці Оксани Левчені.",
  keywords: ALL_DEFAULT_KEYWORDS,
  authors: [{ name: ARTIST_EN, url: SITE_URL }, { name: ARTIST_UK, url: SITE_URL }],
  creator: `${ARTIST_EN} (${ARTIST_UK})`,
  publisher: ARTIST_EN,
  generator: "ksherif",
  alternates: {
    canonical: SITE_URL,
    languages: {
      en: SITE_URL,
      uk: SITE_URL,
      "x-default": SITE_URL,
    },
  },
  openGraph: {
    title: `${ARTIST_FULL_BRAND} | Contemporary Artist Portfolio`,
    description:
      "Official portfolio of Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя). Офіційне портфоліо сучасної української художниці Оксани Левчені.",
    url: SITE_URL,
    siteName: ARTIST_FULL_BRAND,
    locale: "en_US",
    alternateLocale: ["uk_UA"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${ARTIST_FULL_BRAND} | Contemporary Artist Portfolio`,
    description:
      "Official portfolio of Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя).",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const enableVercelAnalytics = process.env.VERCEL === "1" || process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === "true"

  const isVisible = process.env.SITE_VISIBLE !== "false" && process.env.VISIBLE !== "false"

  if (!isVisible) {
    return (
      <html lang="en">
        <body className="antialiased">
          <UnderConstruction />
        </body>
      </html>
    )
  }

  const artistJsonLd = buildArtistPersonJsonLd()

  return (
    <html lang="en">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(artistJsonLd) }}
        />
        {children}
        <footer className="fixed bottom-0 left-0 right-0 border-t border-neutral-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-3 text-center text-[11px] text-neutral-700">
            Copyright (c) 2020-2026 Oksana Levchenya (Оксана Левченя). All Rights Reserved.
          </div>
        </footer>
        {enableVercelAnalytics && <Analytics />}
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-P96RXTVJ"
          strategy="afterInteractive"
        />
        <Script id="gtm-gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
      </body>
    </html>
  )
}
