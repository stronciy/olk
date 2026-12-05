import Link from "next/link"
import type { Metadata } from "next"
import { pool } from "@/lib/db"
import {
  ARTIST_EN,
  ARTIST_UK,
  buildNewsArticleJsonLd,
  buildPageMetadata,
} from "@/lib/seo"

export const dynamic = "force-dynamic"

const formatDateForView = (s: string) => {
  const v = s?.includes("T") ? s : s?.replace(" ", "T")
  const d = v ? new Date(v) : null
  if (!d || Number.isNaN(d.getTime())) return s || ""
  const dd = String(d.getDate()).padStart(2, "0")
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const yyyy = String(d.getFullYear())
  return `${dd}.${mm}.${yyyy}`
}

const extractFirstImageSrc = (html: string) => {
  if (!html) return undefined
  try {
    const m = html.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i)
    return m?.[1]
  } catch {
    return undefined
  }
}

const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="100%" height="100%" fill="#e5e7eb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-size="24" font-family="Arial, sans-serif">No image</text></svg>`
  )

async function fetchNews(id: number) {
  try {
    const conn = await pool.getConnection()
    try {
      const [rows]: any = await conn.query(
        "SELECT id, title, date, text, content, summary, category, coverUrl, previewUrl FROM InformationNews WHERE id = ? AND COALESCE(draft, 0) = 0 LIMIT 1",
        [id]
      )
      return rows?.[0] || null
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
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id: idStr } = await params
  const id = Number(idStr)
  if (!Number.isFinite(id) || id <= 0) return {}
  const n = await fetchNews(id)
  if (!n) {
    return buildPageMetadata({
      title: `News — ${ARTIST_EN} (${ARTIST_UK})`,
      description: `News and exhibitions of ${ARTIST_EN} (${ARTIST_UK}).`,
      path: `/news/${id}`,
      noIndex: true,
    })
  }
  const title = String(n.title || "News")
  const rawDesc = String(n.summary || n.text || "").trim()
  const description = rawDesc
    ? `${rawDesc} — ${ARTIST_EN} (${ARTIST_UK})`
    : `${title} — news by ${ARTIST_EN} (${ARTIST_UK}).`
  const img = String(n.coverUrl || n.previewUrl || extractFirstImageSrc(String(n.content || "")) || "")

  return buildPageMetadata({
    title: `${title} — News`,
    description: description.slice(0, 300),
    path: `/news/${id}`,
    keywords: [title, String(n.category || "")].filter(Boolean),
    image: img || null,
    type: "article",
  })
}

export default async function NewsItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: idStr } = await params
  const id = Number(idStr)
  const n = Number.isFinite(id) && id > 0 ? await fetchNews(id) : null
  const title = String(n?.title || "")
  const date = String(n?.date || "")
  const summary = String(n?.summary || "")
  const shortText = String(n?.text || "")
  const content = String(n?.content || "")
  const previewUrl = String(n?.coverUrl || n?.previewUrl || extractFirstImageSrc(content) || PLACEHOLDER_IMG)

  const jsonLd = n
    ? buildNewsArticleJsonLd({
        id,
        title,
        description: summary || shortText || title,
        datePublished: date ? new Date(date).toISOString() : undefined,
        image: previewUrl.startsWith("data:") ? undefined : previewUrl,
      })
    : null

  return (
    <div className="min-h-screen bg-white text-black pb-16">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <main className="max-w-4xl mx-auto px-4 md:px-8 py-8 md:py-16">
        <header className="flex items-center justify-between mb-10 text-[11px] tracking-[0.2em] uppercase">
          <Link href="/" className="flex items-center gap-2 hover:text-gray-500">
            <img src="/icon0.svg" alt={`${ARTIST_EN} (${ARTIST_UK})`} title={`${ARTIST_EN} — ${ARTIST_UK}`} className="h-4 w-auto" />
            <span>{ARTIST_EN} / {ARTIST_UK}</span>
          </Link>
          <nav className="flex gap-4">
            <Link href="/" className="hover:text-gray-500">
              Work
            </Link>
            <Link href="/news" className="hover:text-gray-500 font-semibold">
              News
            </Link>
            <Link href="/contacts" className="hover:text-gray-500">
              Contacts
            </Link>
          </nav>
        </header>

        {n ? (
          <article className="flex flex-col gap-8">
            <div className="w-full aspect-video bg-gray-100 overflow-hidden">
              <img
                src={previewUrl}
                alt={`${title} — ${ARTIST_EN} (${ARTIST_UK})`}
                title={`${title} — ${ARTIST_EN} (${ARTIST_UK})`}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-xs text-gray-400 uppercase tracking-widest">
                {formatDateForView(date)}
              </span>
              <h1 className="text-3xl md:text-4xl font-light uppercase tracking-wide">
                {title}
              </h1>
              <p className="text-xs text-neutral-500 uppercase tracking-wider">
                {ARTIST_EN} · {ARTIST_UK}
              </p>
              {shortText && (
                <p className="text-gray-600 font-light leading-relaxed">
                  {shortText}
                </p>
              )}
            </div>

            <div
              className="prose prose-gray max-w-none font-light leading-relaxed"
              dangerouslySetInnerHTML={{ __html: content || summary }}
            />

            <div>
              <Link
                href="/news"
                className="text-xs tracking-[0.2em] uppercase border-b border-gray-300 pb-1 hover:text-gray-600"
              >
                Back to all news
              </Link>
            </div>
          </article>
        ) : (
          <div className="text-xs text-red-600">News not found</div>
        )}
      </main>
    </div>
  )
}
