import { createFileRoute } from "@tanstack/react-router";
import fs from "node:fs";
import path from "node:path";

function getConfigFilePaths(): string[] {
  const paths = [path.resolve(process.cwd(), "public", "site-config.json")];
  const outputPublic = path.resolve(process.cwd(), ".output", "public", "site-config.json");
  if (fs.existsSync(path.dirname(outputPublic))) {
    paths.push(outputPublic);
  }
  return paths;
}

function readExistingConfig(): any {
  const cached = (globalThis as any).__VAICH_LIVE_CONFIG__;
  if (cached && Array.isArray(cached.products)) {
    return cached;
  }
  for (const filePath of getConfigFilePaths()) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (parsed && Array.isArray(parsed.products)) {
          (globalThis as any).__VAICH_LIVE_CONFIG__ = parsed;
          return parsed;
        }
      }
    } catch {
      // try next
    }
  }
  return null;
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
  "Content-Type": "application/json; charset=utf-8",
};

export const Route = createFileRoute("/api/site-config")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const data = readExistingConfig();
          if (data) {
            return Response.json(data, { headers: NO_STORE_HEADERS });
          }
        } catch (err: any) {
          console.warn("[api.site-config GET error]:", err);
        }

        return Response.json({ ok: false, error: "Config not found" }, { status: 404, headers: NO_STORE_HEADERS });
      },

      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as any;
          if (!body || !body.products || !Array.isArray(body.products)) {
            return Response.json({ ok: false, error: "Invalid config payload" }, { status: 400, headers: NO_STORE_HEADERS });
          }

          const existing = readExistingConfig() || {};
          const merged = {
            ...existing,
            ...body,
            // Preserve existing blogPosts / banners / admin fields if omitted by client payload
            blogPosts: Array.isArray(body.blogPosts) && body.blogPosts.length > 0 ? body.blogPosts : existing.blogPosts,
            heroSlides: Array.isArray(body.heroSlides) && body.heroSlides.length > 0 ? body.heroSlides : existing.heroSlides,
            promoBanner: body.promoBanner || existing.promoBanner,
            inArticleBanner: body.inArticleBanner || existing.inArticleBanner,
            instagramUrl: body.instagramUrl || existing.instagramUrl,
            masterPin: body.masterPin || existing.masterPin,
            adminUsers: Array.isArray(body.adminUsers) && body.adminUsers.length > 0 ? body.adminUsers : existing.adminUsers,
            updatedAt: body.updatedAt || new Date().toISOString(),
          };

          (globalThis as any).__VAICH_LIVE_CONFIG__ = merged;
          const serialized = JSON.stringify(merged, null, 2);

          for (const filePath of getConfigFilePaths()) {
            try {
              const dir = path.dirname(filePath);
              if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
              fs.writeFileSync(filePath, serialized, "utf-8");
            } catch (writeErr) {
              console.warn(`[api.site-config write warning for ${filePath}]:`, writeErr);
            }
          }

          return Response.json(
            {
              ok: true,
              updatedAt: merged.updatedAt,
              message: "Config saved successfully on server",
            },
            { headers: NO_STORE_HEADERS },
          );
        } catch (err: any) {
          console.error("[api.site-config POST error]:", err);
          return Response.json({ ok: false, error: err?.message || String(err) }, { status: 500, headers: NO_STORE_HEADERS });
        }
      },
    },
  },
});
