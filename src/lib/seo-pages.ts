export const SITE_ORIGIN = "https://vaich.ir";
const SOCIAL_IMAGE = SITE_ORIGIN + "/vaich-logo.png";

export type Crumb = { name: string; href: string };

export function breadcrumbSchema(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "صفحه اصلی", href: "/" }, ...crumbs].map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: SITE_ORIGIN + crumb.href,
    })),
  };
}

export function jsonLdScript(schema: object) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(schema).replace(/</g, "\\u003c"),
  };
}

export function pageHead(href: string, title: string, description: string, noindex = false) {
  const url = SITE_ORIGIN + href;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      ...(noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SOCIAL_IMAGE },
      { property: "og:image:alt", content: "نشان فروشگاه وایچ" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: SOCIAL_IMAGE },
      { name: "twitter:image:alt", content: "نشان فروشگاه وایچ" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
