import type { Metadata } from "next"
import ContactsClient from "@/components/ContactsClient"
import { SITE_URL, ARTIST_EN, ARTIST_UK, buildPageMetadata } from "@/lib/seo"

export const metadata: Metadata = buildPageMetadata({
  title: "Contacts",
  description:
    "Studio address, email, phone, and social links for Ukrainian contemporary artist Oksana Levchenya (Оксана Левченя) and OLK Manufactory in Kyiv. Контакти художниці Оксани Левчені, Київ.",
  path: "/contacts",
  keywords: ["contacts", "studio Kyiv", "контакти", "студія Київ"],
  type: "profile",
})

export default function ContactsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    url: `${SITE_URL}/contacts`,
    name: `Contacts — ${ARTIST_EN} (${ARTIST_UK})`,
    inLanguage: ["en", "uk"],
    mainEntity: {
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
      <ContactsClient />
    </>
  )
}
