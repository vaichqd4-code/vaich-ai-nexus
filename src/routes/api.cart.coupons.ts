import { createFileRoute } from "@tanstack/react-router";
import { handleCartRequest } from "@/lib/cart-adapter.server";

export const Route = createFileRoute("/api/cart/coupons")({
  server: {
    handlers: {
      GET: ({ request }) => handleCartRequest("coupons", request),
      POST: ({ request }) => handleCartRequest("coupons", request),
      PUT: ({ request }) => handleCartRequest("coupons", request),
      DELETE: ({ request }) => handleCartRequest("coupons", request),
    },
  },
});
