import { createFileRoute } from "@tanstack/react-router";
import { cartEnabled } from "@/lib/cart-adapter.server";

export const Route = createFileRoute("/api/cart/status")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          { enabled: cartEnabled() },
          { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
        ),
    },
  },
});
