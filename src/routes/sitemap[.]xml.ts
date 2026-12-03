import { createFileRoute } from "@tanstack/react-router";
import { DEFAULT_PRODUCTS } from "@/lib/products";
import { BLOG_POSTS } from "@/lib/blog-data";
import fs from "node:fs";
import path from "node:path";

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function loadLiveItems() {
  let products: any[] = DEFAULT_PRODUCTS;
  let blogPosts: any[] = BLOG_POSTS;
  let updatedAt = new Date().toISOString().split("T")[0];

  try {
    const configPath = path.resolve(process.cwd(), "public", "site-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      if (Array.isArray(parsed?.products) && parsed.products.length > 0) {
        products = parsed.products;
      }
      if (Array.isArray(parsed?.blogPosts) && parsed.blogPosts.length > 0) {
        const map = new Map<string, any>();
        for (const b of BLOG_POSTS) map.set(b.slug, b);
        for (const b of parsed.blogPosts) if (b?.slug) map.set(b.slug, b);
        blogPosts = Array.from(map.values());
      }
      if (parsed?.updatedAt) {
        updatedAt = String(parsed.updatedAt).split("T")[0];
      }
    }
  } catch {
    // fallback to defaults
  }

  return { products, blogPosts, updatedAt };
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { products, blogPosts, updatedAt } = loadLiveItems();

        const staticPages = [
          { loc: "https://vaich.ir/", changefreq: "daily", priority: "1.0" },
          { loc: "https://vaich.ir/products", changefreq: "daily", priority: "0.95" },
          { loc: "https://vaich.ir/blog", changefreq: "daily", priority: "0.9" },
          { loc: "https://vaich.ir/why", changefreq: "monthly", priority: "0.7" },
          { loc: "https://vaich.ir/faq", changefreq: "weekly", priority: "0.75" },
          { loc: "https://vaich.ir/support", changefreq: "monthly", priority: "0.7" },
          { loc: "https://vaich.ir/terms", changefreq: "monthly", priority: "0.5" },
          { loc: "https://vaich.ir/privacy", changefreq: "monthly", priority: "0.5" },
        ];

        const productEntries = products
          .filter((p) => p?.slug)
          .map((p) => ({
            loc: `https://vaich.ir/products/${encodeURIComponent(p.slug)}`,
            lastmod: updatedAt,
            changefreq: "daily",
            priority: "0.9",
          }));

        const blogEntries = blogPosts
          .filter((b) => b?.slug)
          .map((b) => ({
            loc: `https://vaich.ir/blog/${encodeURIComponent(b.slug)}`,
            lastmod: (b.updatedAt || b.publishedAt || updatedAt).split("T")[0],
            changefreq: "weekly",
            priority: "0.85",
          }));

        const allEntries = [
          ...staticPages.map((s) => ({ ...s, lastmod: updatedAt })),
          ...productEntries,
          ...blogEntries,
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allEntries
  .map(
    (item) => `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

        return new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=600",
          },
        });
      },
    },
  },
});
