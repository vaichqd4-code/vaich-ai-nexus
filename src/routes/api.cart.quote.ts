import { createFileRoute } from "@tanstack/react-router";
import { handleCartRequest } from "@/lib/cart-adapter.server";

export const Route = createFileRoute("/api/cart/quote")({
  server: {
    handlers: {
      POST: ({ request }) => handleCartRequest("quote", request),
    },
  },
});
