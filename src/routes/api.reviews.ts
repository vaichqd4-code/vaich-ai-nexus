import { createFileRoute } from "@tanstack/react-router";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PRODUCTS,
  DEFAULT_CATEGORY_ROWS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_HERO_SLIDES,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_IN_ARTICLE_BANNER,
  getGithubToken,
  type ProductReview,
} from "@/lib/products";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
  "Content-Type": "application/json; charset=utf-8",
};

function getConfigFilePaths(): string[] {
  const paths = [path.resolve(process.cwd(), "public", "site-config.json")];
  const outputPublic = path.resolve(process.cwd(), ".output", "public", "site-config.json");
  if (fs.existsSync(path.dirname(outputPublic))) {
    paths.push(outputPublic);
  }
  return paths;
}

function loadLiveConfig(): any {
  const cached = (globalThis as any).__VAICH_LIVE_CONFIG__;
  if (cached && Array.isArray(cached.products) && cached.products.length > 0) {
    return cached;
  }
  for (const filePath of getConfigFilePaths()) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) {
          (globalThis as any).__VAICH_LIVE_CONFIG__ = parsed;
          return parsed;
        }
      }
    } catch {
      // try next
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

async function syncReviewConfigToGithub(serializedJson: string): Promise<void> {
  try {
    const token = process.env.GITHUB_TOKEN || getGithubToken();
    if (!token) return;
    const owner = "vaichqd4-code";
    const repo = "vaich-ai-nexus";
    const filePath = "public/site-config.json";
    const metaRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=main&_t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github.v3+json",
        },
        signal: AbortSignal.timeout(3500),
      },
    );
    if (!metaRes.ok) return;
    const meta = (await metaRes.json()) as any;
    const sha = meta?.sha;
    if (!sha) return;

    const contentB64 = Buffer.from(serializedJson, "utf-8").toString("base64");
    await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github.v3+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: `[Review] Pending customer review submitted: ${new Date().toISOString()}`,
        content: contentB64,
        sha,
        branch: "main",
      }),
      signal: AbortSignal.timeout(4500),
    });
  } catch (err) {
    console.warn("[api.reviews github sync warning]:", err);
  }
}

export const Route = createFileRoute("/api/reviews")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json().catch(() => null)) as any;
          if (!body) {
            return Response.json({ ok: false, error: "Invalid request body" }, { status: 400, headers: NO_STORE_HEADERS });
          }

          if (typeof body.honeypot === "string" && body.honeypot.trim().length > 0) {
            return Response.json({ ok: true }, { headers: NO_STORE_HEADERS });
          }

          const productSlug = String(body.productSlug || "").trim();
          const cleanComment = String(body.comment || "").replace(/<[^>]*>?/gm, "").trim().slice(0, 600);
          const cleanAuthor = String(body.author || "").replace(/<[^>]*>?/gm, "").trim().slice(0, 50) || "کاربر خریدار";
          const rawRating = Number(body.rating);
          const rating = Number.isFinite(rawRating) ? Math.max(1, Math.min(5, Math.round(rawRating))) : 5;

          if (!productSlug || !cleanComment) {
            return Response.json(
              { ok: false, error: "لطفاً متن دیدگاه خود را وارد کنید." },
              { status: 400, headers: NO_STORE_HEADERS },
            );
          }

          const config = loadLiveConfig();
          const targetIdx = Array.isArray(config.products)
            ? config.products.findIndex((p: any) => p.slug === productSlug)
            : -1;

          if (targetIdx === -1) {
            return Response.json({ ok: false, error: "محصول یافت نشد." }, { status: 404, headers: NO_STORE_HEADERS });
          }

          const review: ProductReview = {
            id: typeof body.id === "string" && body.id.trim() ? body.id.trim() : `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            author: cleanAuthor,
            rating,
            comment: cleanComment,
            createdAt: new Date().toISOString(),
            verified: false,
            status: "pending",
          };

          const nextProducts = config.products.map((p: any, idx: number) => {
            if (idx !== targetIdx) return p;
            const existingReviews = Array.isArray(p.reviews) ? p.reviews : [];
            return {
              ...p,
              reviews: [review, ...existingReviews],
            };
          });

          const nextConfig = {
            ...config,
            products: nextProducts,
            updatedAt: new Date().toISOString(),
          };

          (globalThis as any).__VAICH_LIVE_CONFIG__ = nextConfig;
          const serialized = JSON.stringify(nextConfig, null, 2);

          for (const filePath of getConfigFilePaths()) {
            try {
              const dir = path.dirname(filePath);
              if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
              fs.writeFileSync(filePath, serialized, "utf-8");
            } catch (writeErr) {
              console.warn(`[api.reviews write warning for ${filePath}]:`, writeErr);
            }
          }

          // Background sync to GitHub (never blocks user response)
          void syncReviewConfigToGithub(serialized);

          return Response.json(
            {
              ok: true,
              review,
              updatedAt: nextConfig.updatedAt,
            },
            { headers: NO_STORE_HEADERS },
          );
        } catch (err: any) {
          console.error("[api.reviews POST error]:", err);
          return Response.json(
            { ok: false, error: err?.message || "خطا در ثبت دیدگاه" },
            { status: 500, headers: NO_STORE_HEADERS },
          );
        }
      },
    },
  },
});
