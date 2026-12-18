import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/cart/status")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { enabled: process.env["VAICH_CART_ENABLED"] === "true" },
          { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
        ),
    },
  },
});
