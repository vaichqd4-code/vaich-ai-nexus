import { createServerFn } from "@tanstack/react-start";
import {
  DEFAULT_PRODUCTS,
  DEFAULT_CATEGORY_ROWS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_IN_ARTICLE_BANNER,
  type SiteConfig,
} from "@/lib/products";

export const getLiveSiteConfigFn = createServerFn({ method: "GET" }).handler(async (): Promise<SiteConfig> => {
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const filePath = path.resolve(process.cwd(), "public", "site-config.json");
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
        return parsed as SiteConfig;
      }
    }
  } catch (err) {
    console.warn("[getLiveSiteConfigFn error]:", err);
  }

  return {
    products: DEFAULT_PRODUCTS,
    categoryRows: DEFAULT_CATEGORY_ROWS,
    layout: "grid",
    promoBanner: DEFAULT_PROMO_BANNER,
    instagramUrl: DEFAULT_INSTAGRAM_URL,
    inArticleBanner: DEFAULT_IN_ARTICLE_BANNER,
  };
});
