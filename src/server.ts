import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);

      // Edge caching on Cloudflare CDN / ArvanCloud to eliminate cold-start TTFB and accelerate FCP/LCP
      const url = new URL(request.url);
      const privatePage = /^\/(?:admin|checkout|cart|account|profile|overview)(?:\/|$)/i.test(url.pathname);
      if (privatePage || normalized.status === 404) {
        const headers = new Headers(normalized.headers);
        headers.set("X-Robots-Tag", normalized.status === 404 || /^\/admin(?:\/|$)/i.test(url.pathname)
          ? "noindex, nofollow" : "noindex, follow");
        return new Response(normalized.body, {
          status: normalized.status,
          statusText: normalized.statusText,
          headers,
        });
      }

      const isStaticAsset =
        url.pathname.startsWith("/assets/") ||
        url.pathname.startsWith("/fonts/") ||
        /\.(webp|woff2|png|jpg|jpeg|svg|ico)$/i.test(url.pathname);

      if (isStaticAsset && request.method === "GET" && normalized.status === 200 && !normalized.headers.has("Cache-Control")) {
        const assetHeaders = new Headers(normalized.headers);
        assetHeaders.set("Cache-Control", "public, max-age=31536000, immutable");
        return new Response(normalized.body, {
          status: normalized.status,
          statusText: normalized.statusText,
          headers: assetHeaders,
        });
      }

      const isPublicHtml =
        (url.pathname === "/" || url.pathname === "/products" || url.pathname.startsWith("/products/")) &&
        request.method === "GET" &&
        normalized.status === 200 &&
        (normalized.headers.get("content-type") || "").includes("text/html");

      if (isPublicHtml && !normalized.headers.has("Cache-Control")) {
        const newHeaders = new Headers(normalized.headers);
        newHeaders.set("Cache-Control", "public, max-age=0, s-maxage=180, stale-while-revalidate=86400");
        newHeaders.set("X-Content-Type-Options", "nosniff");
        newHeaders.set("X-Frame-Options", "SAMEORIGIN");
        newHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return new Response(normalized.body, {
          status: normalized.status,
          statusText: normalized.statusText,
          headers: newHeaders,
        });
      }

      return normalized;
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
