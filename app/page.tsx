import Link from "next/link"
import type { Metadata } from "next"
import HomeClient from "@/components/HomeClient"
import { pool } from "@/lib/db"
import {
  SITE_URL,
  ARTIST_EN,
  ARTIST_UK,
  ARTIST_FULL_BRAND,
  buildPageMetadata,
} from "@/lib/seo"

export const dynamic = "force-dynamic"

export const metadata: Metadata = buildPageMetadata({
  title: `${ARTIST_FULL_BRAND} — Contemporary Artist Portfolio`,
  description:
    "Explore works, tapestries, sculptures, paintings, exhibitions, and news by Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя / OLK Manufactory). Роботи, гобелени, скульптура, живопис та виставки сучасної української художниці Оксани Левчені.",
  path: "/",
  type: "website",
})

async function getPortfolioIndex(): Promise<Array<{ slug: string; title: string; year: number | null; type: string | null }>> {
  try {
    const conn = await pool.getConnection()
    try {
      const [rows]: any = await conn.query(
        "SELECT slug, title, year, type FROM WorkItem WHERE published = 1 AND slug IS NOT NULL AND slug != '' ORDER BY position ASC, id DESC LIMIT 300"
      )
      return (rows || []) as Array<{ slug: string; title: string; year: number | null; type: string | null }>
    } finally {
      conn.release()
    }
  } catch {
    return []
  }
}

export default async function HomePage() {
  const works = await getPortfolioIndex()

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: SITE_URL,
    name: `${ARTIST_FULL_BRAND} — Works & Portfolio`,
    description:
      "Complete portfolio of artworks by Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя).",
    inLanguage: ["en", "uk"],
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#artist`,
      name: ARTIST_EN,
      alternateName: ARTIST_UK,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: works.length,
      itemListElement: works.slice(0, 50).map((w, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: w.title,
        url: `${SITE_URL}/works/${encodeURIComponent(w.slug)}`,
      })),
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <HomeClient />
      <section aria-label="Oksana Levchenya — Оксана Левченя Portfolio Index" className="sr-only">
        <h1>{ARTIST_EN} ({ARTIST_UK}) — Contemporary Ukrainian Artist Portfolio</h1>
        <p>
          Official portfolio of {ARTIST_EN} ({ARTIST_UK}), founder of OLK Manufactory.
          Tapestries, sculptures, paintings, installations, exhibitions, awards, and news.
        </p>
        <p lang="uk">
          Офіційне портфоліо сучасної української художниці Оксани Левчені (OLK Manufactory):
          гобелени, скульптура, живопис, інсталяції, виставки, нагороди та новини.
        </p>
        <ul>
          {works.map((w) => (
            <li key={w.slug}>
              <Link href={`/works/${encodeURIComponent(w.slug)}`}>
                {w.title}
                {w.year ? ` (${w.year})` : ""}
                {w.type ? ` — ${w.type}` : ""} — {ARTIST_EN} / {ARTIST_UK}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
