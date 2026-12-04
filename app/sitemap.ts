import type { MetadataRoute } from "next"
import { pool } from "@/lib/db"
import { SITE_URL } from "@/lib/seo"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/news`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/contacts`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/websites`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ]

  try {
    const conn = await pool.getConnection()
    try {
      const [works]: any = await conn.query(
        "SELECT slug, updatedAt FROM WorkItem WHERE published = 1 AND slug IS NOT NULL AND slug != '' ORDER BY id DESC"
      )
      for (const w of works || []) {
        entries.push({
          url: `${SITE_URL}/works/${encodeURIComponent(String(w.slug))}`,
          lastModified: w.updatedAt ? new Date(w.updatedAt) : now,
          changeFrequency: "monthly",
          priority: 0.8,
        })
      }

      const [news]: any = await conn.query(
        "SELECT id, updatedAt FROM InformationNews WHERE COALESCE(draft, 0) = 0 ORDER BY date DESC, id DESC"
      )
      for (const n of news || []) {
        entries.push({
          url: `${SITE_URL}/news/${Number(n.id)}`,
          lastModified: n.updatedAt ? new Date(n.updatedAt) : now,
          changeFrequency: "monthly",
          priority: 0.7,
        })
      }
    } finally {
      conn.release()
    }
  } catch {
    // Return static entries if DB is unavailable during build
  }

  return entries
}
