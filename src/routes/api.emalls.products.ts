import { createFileRoute } from "@tanstack/react-router";
import { DEFAULT_PRODUCTS, DEFAULT_CATEGORY_ROWS, getProductPricingSummary } from "@/lib/products";
import fs from "node:fs";
import path from "node:path";

function loadLiveCatalog() {
  let products = DEFAULT_PRODUCTS;
  let categoryRows = DEFAULT_CATEGORY_ROWS;
  let updatedAt = new Date().toISOString();

  try {
    const configPath = path.resolve(process.cwd(), "public", "site-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      if (Array.isArray(parsed?.products) && parsed.products.length > 0) {
        products = parsed.products;
      }
      if (Array.isArray(parsed?.categoryRows) && parsed.categoryRows.length > 0) {
        categoryRows = parsed.categoryRows;
      }
      if (parsed?.updatedAt) {
        updatedAt = String(parsed.updatedAt);
      }
    }
  } catch {
    // fallback to defaults
  }

  return { products, categoryRows, updatedAt };
}

export const Route = createFileRoute("/api/emalls/products")({
  server: {
    handlers: {
      GET: async () => {
        const { products, categoryRows, updatedAt } = loadLiveCatalog();
        const catMap = new Map<string, string>();
        for (const c of categoryRows) {
          if (c?.id && c?.title) catMap.set(c.id, c.title);
        }

        const items = products
          .filter((p) => p?.slug && p?.name)
          .map((p) => {
            const pricing = getProductPricingSummary(p);
            const rawImage = p.iconUrl || "/vaich-logo.png";
            const imageUrl = rawImage.startsWith("http")
              ? rawImage
              : `https://vaich.ir${rawImage.startsWith("/") ? "" : "/"}${rawImage}`;

            return {
              id: p.slug,
              title: p.name,
              price: Math.round(pricing.minPrice || p.price || 0),
              old_price: Math.round(pricing.singleOriginalPrice || p.originalPrice || pricing.minPrice || p.price || 0),
              category: (p.categoryId && catMap.get(p.categoryId)) || "اشتراک‌های دیجیتال و هوش مصنوعی",
              image_url: imageUrl,
              page_url: `https://vaich.ir/products/${encodeURIComponent(p.slug)}`,
              is_available: !pricing.isOutOfStock && p.inStock !== false,
            };
          });

        return Response.json(
          {
            total: items.length,
            currency: "IRT",
            updated_at: updatedAt,
            products: items,
          },
          {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "public, max-age=120, s-maxage=300",
            },
          },
        );
      },
    },
  },
});
