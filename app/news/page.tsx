import type { Metadata } from "next"
import NewsClient from "@/components/NewsClient"
import { SITE_URL, ARTIST_EN, ARTIST_UK, buildPageMetadata } from "@/lib/seo"

export const metadata: Metadata = buildPageMetadata({
  title: "News",
  description:
    "Latest exhibitions, art fairs, publications, and news about Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя). Останні новини, виставки та публікації художниці Оксани Левчені.",
  path: "/news",
  keywords: ["exhibitions", "art news", "виставки", "новини мистецтва"],
  type: "website",
})

export default function NewsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: `${SITE_URL}/news`,
    name: `News — ${ARTIST_EN} (${ARTIST_UK})`,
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
      <NewsClient />
    </>
  )
}
