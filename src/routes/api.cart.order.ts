import { createFileRoute } from "@tanstack/react-router";
import { handleCartRequest } from "@/lib/cart-adapter.server";

export const Route = createFileRoute("/api/cart/order")({
  server: {
    handlers: {
      POST: ({ request }) => handleCartRequest("order", request),
    },
  },
});
