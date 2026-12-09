import type { MetadataRoute } from 'next'

// No search engine or crawler may read any page.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } }
}
