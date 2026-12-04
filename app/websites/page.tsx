import type { Metadata } from "next"
import WebsitesClient from "@/components/WebsitesClient"
import { SITE_URL, ARTIST_EN, ARTIST_UK, buildPageMetadata } from "@/lib/seo"

export const metadata: Metadata = buildPageMetadata({
  title: "Websites & Links",
  description:
    "Official websites, galleries, and partner links associated with Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя) and OLK Manufactory. Офіційні сайти та ресурси Оксани Левчені.",
  path: "/websites",
  keywords: ["official links", "galleries", "сайти", "галереї"],
  type: "website",
})

export default function WebsitesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: `${SITE_URL}/websites`,
    name: `Websites — ${ARTIST_EN} (${ARTIST_UK})`,
    inLanguage: ["en", "uk"],
    about: {
      "@type": "Person",
      "@id": `${SITE_URL}/#artist`,
      name: ARTIST_EN,
      alternateName: ARTIST_UK,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WebsitesClient />
    </>
  )
}
