import { Link, useLocation } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import {
  postCart,
  type CartItem,
  type CartQuote,
  useCart,
  useCartAvailability,
} from "@/lib/cart-client";
import { formatPrice, toPersianDigits } from "@/lib/products";

function MiniCart({ items, productPage }: { items: CartItem[]; productPage: boolean }) {
  const [quoted, setQuoted] = useState<{ items: CartItem[]; total?: number }>();
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      // Only public catalogue IDs and quantities; never include the buyer or checkout fields.
      void postCart<CartQuote>("/api/cart/quote", { items }, controller.signal)
        .then((response) => {
          if (!controller.signal.aborted) setQuoted({ items, total: response.totalToman });
        })
        .catch(() => {
          if (!controller.signal.aborted) setQuoted({ items });
        });
    }, 170);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [items]);

  const count = items.reduce((total, item) => total + item.quantity, 0);
  const isCurrent = quoted?.items === items;
  const total = isCurrent ? quoted.total : undefined;
  return (
    <aside
      dir="rtl"
      aria-label="خلاصهٔ ثابت سبد خرید"
      data-testid="sticky-cart-summary"
      className={`fixed right-3 z-30 flex w-[min(17rem,calc(100%-5.5rem))] items-center justify-between gap-2 rounded-2xl border border-border bg-background px-2.5 py-2 shadow-lg sm:right-6 md:bottom-5 ${
        productPage
          ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(0.9rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-muted-foreground">
          {toPersianDigits(count)} کالا در سبد
        </p>
        <p role="status" className="text-xs font-black text-foreground sm:text-sm">
          {total === undefined
            ? isCurrent
              ? "مبلغ در سبد خرید"
              : "در حال بررسی مبلغ…"
            : formatPrice(total)}
        </p>
      </div>
      <Link
        to="/cart"
        aria-label="رفتن به سبد خرید"
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-2.5 text-xs font-bold text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ShoppingCart aria-hidden="true" size={14} /> سبد خرید
      </Link>
    </aside>
  );
}

export function StickyCartSummary() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const items = useCart();
  const available = useCartAvailability();
  const publicPage =
    pathname === "/" ||
    /^\/(?:products|blog)(?:\/|$)/.test(pathname) ||
    /^\/(?:support|faq|terms|privacy|why)\/?$/.test(pathname);
  if (!available || !items.length || !publicPage) return null;
  return <MiniCart items={items} productPage={/^\/products\/[^/]/.test(pathname)} />;
}
