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

async function getInitialPortfolio() {
  try {
    const conn = await pool.getConnection()
    try {
      const [sections]: any = await conn.query(
        "SELECT id, slug, name FROM WorkSection WHERE visible = 1 ORDER BY position ASC, id ASC"
      )
      const [items]: any = await conn.query(
        `SELECT w.id, w.title, w.slug, w.description, w.year, w.type, w.location, w.collaborators
         FROM WorkItem w
         LEFT JOIN WorkSection s ON s.id = w.sectionId
         WHERE w.published = 1 AND COALESCE(s.visible, 1) = 1
         ORDER BY w.position ASC, w.id DESC`
      )
      const [mediaRows]: any = await conn.query(
        "SELECT id, itemId, type, url, thumbnail, alt, caption FROM WorkMedia ORDER BY position ASC, id ASC"
      )
      const mediaByItem = new Map<number, any[]>()
      for (const m of mediaRows || []) {
        const list = mediaByItem.get(m.itemId) || []
        list.push({
          id: Number(m.id),
          type: String(m.type).toLowerCase() === "video" ? ("video" as const) : ("image" as const),
          url: String(m.url || ""),
          thumbnail: typeof m.thumbnail === "string" ? m.thumbnail : null,
          alt: typeof m.alt === "string" ? m.alt : null,
          caption: typeof m.caption === "string" ? m.caption : null,
        })
        mediaByItem.set(m.itemId, list)
      }
      const mappedItems = (items || []).map((i: any) => ({
        id: Number(i.id),
        title: String(i.title || ""),
        slug: String(i.slug || ""),
        description: typeof i.description === "string" ? i.description : undefined,
        year: typeof i.year === "number" ? i.year : undefined,
        type: typeof i.type === "string" ? i.type : undefined,
        location: typeof i.location === "string" ? i.location : undefined,
        collaborators: typeof i.collaborators === "string" ? i.collaborators : undefined,
        media: mediaByItem.get(Number(i.id)) || [],
      }))
      return {
        sections: (sections || []).map((s: any) => ({
          id: Number(s.id),
          slug: String(s.slug || ""),
          name: String(s.name || ""),
        })),
        works: mappedItems,
      }
    } finally {
      conn.release()
    }
  } catch {
    return { sections: [], works: [] }
  }
}

export default async function HomePage() {
  const { sections, works } = await getInitialPortfolio()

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
      itemListElement: works.slice(0, 50).map((w: any, idx: number) => ({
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
      <HomeClient initialSections={sections} initialItems={works} />
      <section aria-label="Oksana Levchenya — Оксана Левченя Portfolio Links" className="sr-only">
        <p>
          Official portfolio of {ARTIST_EN} ({ARTIST_UK}), founder of OLK Manufactory.
          Tapestries, sculptures, paintings, installations, exhibitions, awards, and news.
        </p>
        <p lang="uk">
          Офіційне портфоліо сучасної української художниці Оксани Левчені (OLK Manufactory):
          гобелени, скульптура, живопис, інсталяції, виставки, нагороди та новини.
        </p>
        <ul>
          {works.map((w: any) => (
            <li key={w.slug}>
              <Link href={`/works/${encodeURIComponent(w.slug)}`}>
                {w.title} — {ARTIST_EN} / {ARTIST_UK}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
