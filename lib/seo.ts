import type { Metadata } from "next"

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://oksanalevchenya.com").replace(/\/+$/, "")

export const ARTIST_EN = "Oksana Levchenya"
export const ARTIST_UK = "Оксана Левченя"
export const ARTIST_FULL_BRAND = `${ARTIST_EN} — ${ARTIST_UK}`

export const DEFAULT_KEYWORDS_EN = [
  "Oksana Levchenya",
  "Oksana Levchenia",
  "OLK Manufactory",
  "Ukrainian folk art",
  "Ukrainian contemporary art",
  "Ukrainian contemporary artist",
  "Ukrainian textile art",
  "Ukrainian tapestry",
  "Ukrainian tapestry artist",
  "Ukrainian kilim rug",
  "Ukrainian paintings for sale",
  "contemporary art Ukraine",
  "Kyiv artist",
  "handwoven tapestry",
  "textile art",
  "sculpture",
  "painting",
  "installation",
]

export const DEFAULT_KEYWORDS_UK = [
  "Оксана Левченя",
  "Оксана Левченя-Константиновська",
  "OLK Manufactory",
  "українська художниця",
  "сучасна українська художниця",
  "сучасне мистецтво України",
  "київська художниця",
  "гобелен ручної роботи",
  "текстильне мистецтво",
  "скульптура",
  "живопис",
  "інсталяція",
]

export const ALL_DEFAULT_KEYWORDS = [...DEFAULT_KEYWORDS_EN, ...DEFAULT_KEYWORDS_UK]

type BuildMetadataOptions = {
  title: string
  description: string
  path?: string
  keywords?: string[]
  image?: string | null
  type?: "website" | "article" | "profile"
  noIndex?: boolean
}

export function absoluteUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`
  return `${SITE_URL}${normalized}`
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  keywords = [],
  image,
  type = "website",
  noIndex = false,
}: BuildMetadataOptions): Metadata {
  const canonical = absoluteUrl(path) || SITE_URL
  const ogImage = absoluteUrl(image)
  const mergedKeywords = Array.from(new Set([...ALL_DEFAULT_KEYWORDS, ...keywords]))

  return {
    title,
    description,
    keywords: mergedKeywords,
    authors: [{ name: ARTIST_EN, url: SITE_URL }, { name: ARTIST_UK, url: SITE_URL }],
    creator: `${ARTIST_EN} (${ARTIST_UK})`,
    publisher: ARTIST_EN,
    alternates: {
      canonical,
      languages: {
        en: canonical,
        uk: canonical,
        "x-default": canonical,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: ARTIST_FULL_BRAND,
      locale: "en_US",
      alternateLocale: ["uk_UA"],
      type,
      images: ogImage ? [{ url: ogImage, alt: title }] : undefined,
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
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
  }
}

export function buildArtistPersonJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#artist`,
        name: ARTIST_EN,
        alternateName: [ARTIST_UK, "Oksana Levchenia", "Оксана Левченя-Константиновська"],
        url: SITE_URL,
        jobTitle: ["Contemporary Artist", "Сучасна художниця"],
        description:
          "Contemporary Ukrainian multidisciplinary artist working across tapestry, sculpture, painting, and installation. Сучасна українська художниця: гобелени, скульптура, живопис, інсталяція.",
        nationality: {
          "@type": "Country",
          name: "Ukraine",
        },
        knowsLanguage: ["en", "uk"],
        worksFor: {
          "@type": "Organization",
          name: "OLK Manufactory",
          url: SITE_URL,
        },
        sameAs: [
          "https://www.instagram.com/olk_manufactory/",
          "https://www.facebook.com/oksana.levcena",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: ARTIST_FULL_BRAND,
        alternateName: [ARTIST_EN, ARTIST_UK],
        inLanguage: ["en", "uk"],
        publisher: { "@id": `${SITE_URL}/#artist` },
        copyrightHolder: { "@id": `${SITE_URL}/#artist` },
      },
    ],
  }
}

export function buildArtworkJsonLd(item: {
  slug: string
  title: string
  description?: string | null
  year?: number | null
  type?: string | null
  location?: string | null
  sectionName?: string | null
  images: string[]
}) {
  const url = `${SITE_URL}/works/${item.slug}`
  const images = item.images.map((img) => absoluteUrl(img)).filter(Boolean)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VisualArtwork",
        "@id": `${url}#artwork`,
        url,
        name: item.title,
        description:
          item.description ||
          `${item.title} — artwork by Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя).`,
        artMedium: item.type || undefined,
        artform: item.sectionName || "Contemporary Art",
        dateCreated: item.year ? String(item.year) : undefined,
        locationCreated: item.location ? { "@type": "Place", name: item.location } : undefined,
        image: images.length ? images : undefined,
        inLanguage: ["en", "uk"],
        creator: {
          "@type": "Person",
          "@id": `${SITE_URL}/#artist`,
          name: ARTIST_EN,
          alternateName: ARTIST_UK,
        },
        artist: {
          "@type": "Person",
          "@id": `${SITE_URL}/#artist`,
          name: ARTIST_EN,
          alternateName: ARTIST_UK,
        },
        copyrightHolder: {
          "@type": "Person",
          "@id": `${SITE_URL}/#artist`,
          name: ARTIST_EN,
          alternateName: ARTIST_UK,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: `${ARTIST_EN} (${ARTIST_UK})`,
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: item.title,
            item: url,
          },
        ],
      },
    ],
  }
}

export function buildNewsArticleJsonLd(article: {
  id: number
  title: string
  description: string
  datePublished?: string
  image?: string
}) {
  const url = `${SITE_URL}/news/${article.id}`
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: url,
    headline: article.title,
    description: article.description,
    datePublished: article.datePublished || undefined,
    image: article.image ? [absoluteUrl(article.image)] : undefined,
    inLanguage: ["en", "uk"],
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#artist`,
      name: ARTIST_EN,
      alternateName: ARTIST_UK,
    },
    publisher: {
      "@type": "Person",
      "@id": `${SITE_URL}/#artist`,
      name: ARTIST_EN,
      alternateName: ARTIST_UK,
    },
    about: {
      "@type": "Person",
      "@id": `${SITE_URL}/#artist`,
      name: ARTIST_EN,
      alternateName: ARTIST_UK,
    },
  }
}
