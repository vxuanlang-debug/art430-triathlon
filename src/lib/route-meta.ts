interface MetaTag {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
}

export interface PageHead {
  meta: Array<MetaTag>;
}

/**
 * Standard head() meta for a page of the club dashboard.
 * @param title page title
 * @param description page description
 * @returns meta tags
 */
export function pageMeta(title: string, description: string): PageHead {
  const full = `${title} — ART 4.30`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
