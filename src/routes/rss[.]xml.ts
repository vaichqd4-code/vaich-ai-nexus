import { createFileRoute } from "@tanstack/react-router";
import { BLOG_POSTS } from "@/lib/blog-data";
import fs from "node:fs";
import path from "node:path";

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildRssXml(): string {
  let blogPosts: any[] = BLOG_POSTS;
  try {
    const configPath = path.resolve(process.cwd(), "public", "site-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      if (Array.isArray(parsed?.blogPosts) && parsed.blogPosts.length > 0) {
        const map = new Map<string, any>();
        for (const b of BLOG_POSTS) map.set(b.slug, b);
        for (const b of parsed.blogPosts) if (b?.slug) map.set(b.slug, b);
        blogPosts = Array.from(map.values());
      }
    }
  } catch {
    // fallback
  }

  const sorted = [...blogPosts].sort(
    (a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime(),
  );

  const itemsXml = sorted
    .filter((p) => p?.slug && p?.title)
    .map((post) => {
      const link = `https://vaich.ir/blog/${encodeURIComponent(post.slug)}`;
      const pubDate = post.publishedAt
        ? new Date(post.publishedAt).toUTCString()
        : new Date().toUTCString();
      const cover = post.coverImage
        ? post.coverImage.startsWith("http")
          ? post.coverImage
          : `https://vaich.ir${post.coverImage}`
        : "https://vaich.ir/vaich-logo.png";

      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(post.excerpt || post.title)}</description>
      <category>${escapeXml(post.category || "هوش مصنوعی")}</category>
      <pubDate>${pubDate}</pubDate>
      <enclosure url="${escapeXml(cover)}" type="image/webp" />
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>مجله تخصصی وایچ | آموزش هوش مصنوعی و بهره‌وری</title>
    <link>https://vaich.ir/blog</link>
    <description>مقالات تخصصی مقایسه اشتراک‌های هوش مصنوعی، راهنمای ChatGPT Plus، Claude Pro، Gemini Pro، تلگرام پرمیوم و مدیریت زمان در VAICH.</title>
    <language>fa-IR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://vaich.ir/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;
}

export const Route = createFileRoute("/rss.xml")({
  server: {
    handlers: {
      GET: async () => {
        return new Response(buildRssXml(), {
          status: 200,
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=600",
          },
        });
      },
    },
  },
});
