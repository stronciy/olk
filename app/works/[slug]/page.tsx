import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { pool } from "@/lib/db"
import {
  ARTIST_EN,
  ARTIST_UK,
  buildArtworkJsonLd,
  buildPageMetadata,
} from "@/lib/seo"

export const dynamic = "force-dynamic"

type WorkRow = {
  id: number
  sectionId: number
  slug: string
  title: string
  description: string | null
  year: number | null
  type: string | null
  location: string | null
  collaborators: string | null
  seoTitle: string | null
  seoDescription: string | null
  seoKeywords: string | null
  canonicalUrl: string | null
  ogImageUrl: string | null
  sectionName: string | null
  sectionSlug: string | null
}

type MediaRow = {
  id: number
  type: string
  url: string
  thumbnail: string | null
  caption: string | null
  alt: string | null
}

type RelatedWorkRow = {
  slug: string
  title: string
}

async function getWorkBySlug(
  slug: string
): Promise<{ item: WorkRow; media: MediaRow[]; related: RelatedWorkRow[] } | null> {
  try {
    const decodedSlug = decodeURIComponent(slug)
    const conn = await pool.getConnection()
    try {
      const [rows]: any = await conn.query(
        `SELECT w.id, w.sectionId, w.slug, w.title, w.description, w.year, w.type, w.location, w.collaborators,
                w.seoTitle, w.seoDescription, w.seoKeywords, w.canonicalUrl, w.ogImageUrl,
                s.name AS sectionName, s.slug AS sectionSlug
         FROM WorkItem w
         LEFT JOIN WorkSection s ON s.id = w.sectionId
         WHERE w.slug = ? AND w.published = 1
         LIMIT 1`,
        [decodedSlug]
      )
      if (!rows?.length) return null
      const item = rows[0] as WorkRow
      const [media]: any = await conn.query(
        "SELECT id, type, url, thumbnail, caption, alt FROM WorkMedia WHERE itemId = ? ORDER BY position ASC, id ASC",
        [item.id]
      )
      const [related]: any = await conn.query(
        "SELECT slug, title FROM WorkItem WHERE sectionId = ? AND id != ? AND published = 1 AND slug IS NOT NULL AND slug != '' ORDER BY position ASC, id DESC LIMIT 6",
        [item.sectionId, item.id]
      )
      return {
        item,
        media: (media || []) as MediaRow[],
        related: (related || []) as RelatedWorkRow[],
      }
    } finally {
      conn.release()
    }
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = await getWorkBySlug(slug)
  if (!data) {
    return buildPageMetadata({
      title: "Artwork Not Found",
      description: `Portfolio of ${ARTIST_EN} (${ARTIST_UK}).`,
      path: `/works/${slug}`,
      noIndex: true,
    })
  }
  const { item, media, related } = data
  const firstImg =
    item.ogImageUrl ||
    media.find((m) => String(m.type).toUpperCase() === "IMAGE")?.url ||
    media.find((m) => m.thumbnail)?.thumbnail ||
    null

  const metaParts = [item.year ? String(item.year) : "", item.type || "", item.sectionName || ""].filter(Boolean)
  const metaSuffix = metaParts.length ? ` (${metaParts.join(", ")})` : ""

  const title = item.seoTitle?.trim() || item.title
  const description =
    item.seoDescription?.trim() ||
    `${item.title}${metaSuffix} — artwork by Ukrainian contemporary artist ${ARTIST_EN} (${ARTIST_UK}). Твір "${item.title}" сучасної української художниці Оксани Левчені.`
  const extraKeywords = [
    item.title,
    item.type || "",
    item.sectionName || "",
    ...(item.seoKeywords ? item.seoKeywords.split(",").map((k) => k.trim()) : []),
  ].filter(Boolean)

  return buildPageMetadata({
    title,
    description: description.slice(0, 300),
    path: item.canonicalUrl?.trim() || `/works/${item.slug}`,
    keywords: extraKeywords,
    image: firstImg,
    type: "article",
  })
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const data = await getWorkBySlug(slug)
  if (!data) notFound()

  const { item, media, related } = data
  const imageUrls = media
    .map((m) => (String(m.type).toUpperCase() === "VIDEO" ? m.thumbnail : m.url))
    .filter((u): u is string => Boolean(u))

  const jsonLd = buildArtworkJsonLd({
    slug: item.slug,
    title: item.title,
    description: item.description,
    year: item.year,
    type: item.type,
    location: item.location,
    sectionName: item.sectionName,
    images: imageUrls,
  })

  return (
    <div className="min-h-screen bg-white text-black pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-14">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-10 text-[11px] tracking-[0.2em] uppercase border-b border-neutral-200 pb-4">
          <Link href="/" className="flex items-center gap-2 hover:text-neutral-500 font-medium">
            <img src="/icon0.svg" alt={`${ARTIST_EN} (${ARTIST_UK})`} title={`${ARTIST_EN} — ${ARTIST_UK}`} className="h-4 w-auto" />
            <span>{ARTIST_EN} / {ARTIST_UK}</span>
          </Link>
          <nav aria-label="Primary" className="flex gap-4">
            <Link href="/" className="hover:text-neutral-500 font-semibold">
              Work
            </Link>
            <Link href="/news" className="hover:text-neutral-500">
              News
            </Link>
            <Link href="/contacts" className="hover:text-neutral-500">
              Contacts
            </Link>
            <Link href="/websites" className="hover:text-neutral-500">
              Websites
            </Link>
          </nav>
        </header>

        <nav aria-label="Breadcrumb" className="text-xs text-neutral-500 mb-6 flex items-center gap-2">
          <Link href="/" className="hover:underline">
            {ARTIST_EN}
          </Link>
          <span>/</span>
          {item.sectionName && (
            <>
              <span>{item.sectionName}</span>
              <span>/</span>
            </>
          )}
          <span className="text-neutral-900">{item.title}</span>
        </nav>

        <article itemScope itemType="https://schema.org/VisualArtwork">
          <meta itemProp="creator" content={`${ARTIST_EN} (${ARTIST_UK})`} />
          {item.year && <meta itemProp="dateCreated" content={String(item.year)} />}
          {item.type && <meta itemProp="artMedium" content={item.type} />}

          <header className="mb-8">
            <h1 itemProp="name" className="text-2xl md:text-3xl font-normal tracking-tight mb-2">
              {item.title}
            </h1>
            <p className="text-xs uppercase tracking-[0.15em] text-neutral-600">
              Artist / Художниця: <strong>{ARTIST_EN}</strong> ({ARTIST_UK})
            </p>
            <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-neutral-700 border-y border-neutral-200 py-3">
              {item.sectionName && (
                <div>
                  <dt className="text-neutral-400 uppercase tracking-wider text-[10px]">Section / Розділ</dt>
                  <dd>{item.sectionName}</dd>
                </div>
              )}
              {item.year && (
                <div>
                  <dt className="text-neutral-400 uppercase tracking-wider text-[10px]">Year / Рік</dt>
                  <dd>{item.year}</dd>
                </div>
              )}
              {item.type && (
                <div>
                  <dt className="text-neutral-400 uppercase tracking-wider text-[10px]">Medium / Техніка</dt>
                  <dd>{item.type}</dd>
                </div>
              )}
              {item.location && (
                <div>
                  <dt className="text-neutral-400 uppercase tracking-wider text-[10px]">Location / Локація</dt>
                  <dd>{item.location}</dd>
                </div>
              )}
            </dl>
            {item.collaborators && (
              <p className="mt-3 text-xs text-neutral-600">
                Collaborators / Співавтори: {item.collaborators}
              </p>
            )}
            {item.description && (
              <p itemProp="description" className="mt-4 text-sm leading-relaxed text-neutral-800 max-w-3xl">
                {item.description}
              </p>
            )}
          </header>

          <section aria-label="Artwork media" className="space-y-8">
            {media.map((m, idx) => {
              const isVideo = String(m.type).toUpperCase() === "VIDEO"
              const altText =
                m.alt ||
                `${item.title} — artwork by ${ARTIST_EN} (${ARTIST_UK})${media.length > 1 ? ` (${idx + 1})` : ""}`
              return (
                <figure key={m.id} className="bg-neutral-50 border border-neutral-200">
                  {isVideo ? (
                    <video
                      src={m.url}
                      poster={m.thumbnail || undefined}
                      controls
                      preload="metadata"
                      className="w-full max-h-[75vh] object-contain bg-black"
                    />
                  ) : (
                    <img
                      src={m.url}
                      alt={altText}
                      title={m.caption || altText}
                      itemProp="image"
                      className="w-full max-h-[80vh] object-contain mx-auto"
                    />
                  )}
                  {m.caption && (
                    <figcaption className="px-4 py-2 text-xs text-neutral-600 border-t border-neutral-200">
                      {m.caption}
                    </figcaption>
                  )}
                </figure>
              )
            })}
          </section>

          <section
            aria-label="Artist attribution"
            className="mt-12 pt-6 border-t border-neutral-200 text-xs text-neutral-600 space-y-2"
          >
            <p>
              <strong>{item.title}</strong> is an original work by Ukrainian contemporary artist{" "}
              <strong>{ARTIST_EN}</strong> (OLK Manufactory).
            </p>
            <p lang="uk">
              <strong>{item.title}</strong> — авторський твір сучасної української художниці{" "}
              <strong>{ARTIST_UK}</strong> (OLK Manufactory).
            </p>
            <div className="pt-2">
              <Link href="/" className="underline hover:text-black">
                ← Back to all works / Усі роботи
              </Link>
            </div>
          </section>

          {related.length > 0 && (
            <section aria-label="More works" className="mt-8 pt-6 border-t border-neutral-200">
              <h2 className="text-xs uppercase tracking-[0.15em] text-neutral-500 mb-3">
                More in {item.sectionName || "Works"} / Інші роботи
              </h2>
              <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/works/${encodeURIComponent(r.slug)}`}
                      className="underline text-neutral-700 hover:text-black"
                    >
                      {r.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>
    </div>
  )
}
