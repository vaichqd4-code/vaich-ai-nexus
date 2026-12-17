import {
  DEFAULT_PRODUCTS,
  DEFAULT_CATEGORY_ROWS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_HERO_SLIDES,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_IN_ARTICLE_BANNER,
  type SiteConfig,
} from "@/lib/products";

export async function getLiveSiteConfigFn(): Promise<SiteConfig> {
  if (typeof window === "undefined") {
    const cached = (globalThis as any).__VAICH_LIVE_CONFIG__ as SiteConfig | undefined;
    if (cached && Array.isArray(cached.products) && cached.products.length > 0) {
      return cached;
    }
    try {
      const fsName = "node:" + "fs";
      const pathName = "node:" + "path";
      const fs = await import(/* @vite-ignore */ fsName);
      const path = await import(/* @vite-ignore */ pathName);
      const candidates = [
        path.resolve(process.cwd(), "public", "site-config.json"),
        path.resolve(process.cwd(), ".output", "public", "site-config.json"),
      ];
      for (const filePath of candidates) {
        if (fs.existsSync(filePath)) {
          const raw = fs.readFileSync(filePath, "utf-8");
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
            (globalThis as any).__VAICH_LIVE_CONFIG__ = parsed as SiteConfig;
            return parsed as SiteConfig;
          }
        }
      }
    } catch (err) {
      console.warn("[getLiveSiteConfigFn SSR error]:", err);
    }
  } else {
    try {
      const res = await fetch(`/api/site-config?v=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          return parsed as SiteConfig;
        }
      }
    } catch {
      // fallback below
    }
  }

  return {
    products: DEFAULT_PRODUCTS,
    categoryRows: DEFAULT_CATEGORY_ROWS,
    layout: "grid",
    promoBanner: DEFAULT_PROMO_BANNER,
    heroSlides: DEFAULT_HERO_SLIDES,
    instagramUrl: DEFAULT_INSTAGRAM_URL,
    inArticleBanner: DEFAULT_IN_ARTICLE_BANNER,
  };
}

// Only serialize settings used by the customer-facing catalog on its first render.
export async function getStorefrontCatalogConfig() {
  const { products, categoryRows, layout, promoBanner, heroSlides, instagramUrl, inArticleBanner, updatedAt } =
    await getLiveSiteConfigFn();
  return { products, categoryRows, layout, promoBanner, heroSlides, instagramUrl, inArticleBanner, updatedAt };
}
