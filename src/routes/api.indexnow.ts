import { createFileRoute } from "@tanstack/react-router";

const INDEXNOW_KEY = "e4d7a90b1c2e4f88a9102b3c4d5e6f77";
const HOST = "vaich.ir";

export const Route = createFileRoute("/api/indexnow")({
  server: {
    handlers: {
      GET: async () => {
        return Response.json({
          status: "active",
          host: HOST,
          keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
          usage: "POST JSON { urls: string[] } to notify Bing, Yandex, and IndexNow",
        });
      },

      POST: async ({ request }) => {
        try {
          const body = (await request.json().catch(() => ({}))) as { urls?: string[] };
          const rawUrls = Array.isArray(body?.urls) && body.urls.length > 0
            ? body.urls
            : [`https://${HOST}`, `https://${HOST}/products`, `https://${HOST}/blog`];

          const urlList = rawUrls
            .filter((u): u is string => typeof u === "string" && u.startsWith(`https://${HOST}`))
            .slice(0, 100);

          if (urlList.length === 0) {
            return Response.json({ ok: false, error: "No valid vaich.ir URLs provided" }, { status: 400 });
          }

          const payload = {
            host: HOST,
            key: INDEXNOW_KEY,
            keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
            urlList,
          };

          const endpoints = [
            { name: "IndexNow", url: "https://api.indexnow.org/indexnow" },
            { name: "Bing", url: "https://www.bing.com/indexnow" },
            { name: "Yandex", url: "https://yandex.com/indexnow" },
          ];

          const results = await Promise.all(
            endpoints.map(async (ep) => {
              try {
                const res = await fetch(ep.url, {
                  method: "POST",
                  headers: { "Content-Type": "application/json; charset=utf-8" },
                  body: JSON.stringify(payload),
                  signal: AbortSignal.timeout(5000),
                });
                return { name: ep.name, status: res.status, ok: res.ok };
              } catch (err: any) {
                return { name: ep.name, status: 0, ok: false, error: err?.message || "timeout" };
              }
            }),
          );

          return Response.json({ ok: true, submitted: urlList.length, results });
        } catch (err: any) {
          return Response.json({ ok: false, error: err?.message || "IndexNow error" }, { status: 500 });
        }
      },
    },
  },
});
