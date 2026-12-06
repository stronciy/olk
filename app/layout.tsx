import type React from "react"
import type { Metadata } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import UnderConstruction from "@/components/UnderConstruction"
import { pool } from "@/lib/db"
import {
  SITE_URL,
  ARTIST_EN,
  ARTIST_UK,
  ARTIST_FULL_BRAND,
  ALL_DEFAULT_KEYWORDS,
  buildArtistPersonJsonLd,
} from "@/lib/seo"

async function getFooterContacts(): Promise<{ email: string; phone: string }> {
  try {
    const conn = await pool.getConnection()
    try {
      const [rows]: any = await conn.query(
        "SELECT email, phone FROM InformationContacts ORDER BY id DESC LIMIT 1"
      )
      const row = rows?.[0]
      return {
        email: String(row?.email || "info@oksanalevchenya.com").trim(),
        phone: String(row?.phone || "").trim(),
      }
    } finally {
      conn.release()
    }
  } catch {
    return { email: "info@oksanalevchenya.com", phone: "" }
  }
}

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

export default async function RootLayout({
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
  const { email, phone } = await getFooterContacts()
  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : ""

  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(artistJsonLd) }}
        />
        <div className="flex-1">{children}</div>
        <footer className="mt-auto border-t border-neutral-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-6 text-center space-y-3">
            {(email || phone) && (
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-neutral-700">
                {email && (
                  <a href={`mailto:${email}`} className="hover:text-black underline underline-offset-2">
                    {email}
                  </a>
                )}
                {phone && (
                  <a href={telHref} className="hover:text-black underline underline-offset-2">
                    {phone}
                  </a>
                )}
              </div>
            )}
            <p className="mx-auto max-w-3xl text-[11px] leading-relaxed text-neutral-500">
              Oksana Levchenya is a leading voice in Ukrainian contemporary art and founder of OLK Manufactory.
              Drawing on Ukrainian folk art heritage, the studio produces museum-grade Ukrainian textile art,
              handwoven Ukrainian tapestry, collectible Ukrainian kilim rug editions, sculptures, and original
              Ukrainian paintings for sale worldwide.
            </p>
            <div className="text-[11px] text-neutral-600">
              Copyright (c) 2020-2026 Oksana Levchenya (Оксана Левченя). All Rights Reserved.
            </div>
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
