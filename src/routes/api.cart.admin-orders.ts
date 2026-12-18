import { createFileRoute } from "@tanstack/react-router";
import { handleCartRequest } from "@/lib/cart-adapter.server";

export const Route = createFileRoute("/api/cart/admin-orders")({
  server: {
    handlers: {
      GET: ({ request }) => handleCartRequest("admin-orders", request),
    },
  },
});
