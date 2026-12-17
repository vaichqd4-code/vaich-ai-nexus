import { createFileRoute } from "@tanstack/react-router";
import { BLOG_POSTS, mergeBlogPosts } from "@/lib/blog-data";
import { matchesProductCategory, PRODUCT_CATEGORIES } from "@/lib/catalog-seo";
import { SITE_ORIGIN } from "@/lib/seo-pages";
import { getLiveSiteConfigFn } from "@/lib/site-config.server";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function verifiedDate(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const day = /^\d{4}-\d{2}-\d{2}(?:T|$)/.exec(value)?.[0]?.slice(0, 10);
  if (!day) return;
  const parsed = new Date(day);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== day) return;
  return day;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const config = await getLiveSiteConfigFn();
        const products = config.products;
        const posts = mergeBlogPosts(BLOG_POSTS, config.blogPosts ?? []);
        const entries = new Map<string, string | undefined>();
        for (const page of ["/", "/products", "/blog", "/why", "/faq", "/support", "/terms", "/privacy"]) {
          entries.set(page, undefined);
        }
        for (const product of products) {
          if (product.slug) {
            const datedProduct = product as typeof product & { updatedAt?: string };
            entries.set(`/products/${encodeURIComponent(product.slug)}`, verifiedDate(datedProduct.updatedAt));
          }
        }
        for (const category of PRODUCT_CATEGORIES) {
          if (products.some((product) => matchesProductCategory(product, category.id))) {
            entries.set(`/products?category=${encodeURIComponent(category.id)}`, undefined);
          }
        }
        const articleCategories = new Set<string>();
        for (const post of posts) {
          if (!post.slug) continue;
          entries.set(`/blog/${encodeURIComponent(post.slug)}`,
            verifiedDate(post.lastUpdatedIsoDate) ?? verifiedDate(post.publishIsoDate));
          if (post.category?.trim()) articleCategories.add(post.category.trim());
        }
        for (const category of articleCategories) {
          entries.set(`/blog?category=${encodeURIComponent(category)}`, undefined);
        }
        const urls = Array.from(entries, ([path, date]) =>
          `  <url><loc>${escapeXml(SITE_ORIGIN + path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`);
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=600",
          },
        });
      },
    },
  },
});
