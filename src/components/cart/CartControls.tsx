import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { useState } from "react";
import { addCartItem, type CartItem, useCart, useCartAvailability } from "@/lib/cart-client";
import { toPersianDigits } from "@/lib/products";

export function CartEntry() {
  const count = useCart().reduce((sum, item) => sum + item.quantity, 0);
  const available = useCartAvailability();
  if (!available) return null;
  return (
    <Link
      to="/cart"
      aria-label={count ? `سبد خرید، ${toPersianDigits(count)} کالا` : "سبد خرید"}
      className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border/70 bg-card/80 text-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:w-10"
    >
      <ShoppingCart aria-hidden="true" size={17} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -left-1 -top-1 min-w-4 rounded-full bg-primary px-0.5 text-center text-[10px] font-bold text-primary-foreground"
        >
          {toPersianDigits(count)}
        </span>
      )}
    </Link>
  );
}

export function AddToCart({ item }: { item: Omit<CartItem, "quantity"> }) {
  const available = useCartAvailability();
  const [notice, setNotice] = useState<{ key: string; added: boolean }>();
  const key = JSON.stringify([item.slug, item.variantId]);
  const currentNotice = notice?.key === key ? notice : undefined;
  if (!available) return null;
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setNotice({ key, added: addCartItem(item) })}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/40 px-4 py-3 text-sm font-bold text-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ShoppingCart aria-hidden="true" size={17} /> افزودن به سبد خرید
      </button>
      <p role="status" className="text-center text-xs text-muted-foreground empty:hidden">
        {currentNotice &&
          (currentNotice.added ? (
            <>
              به سبد اضافه شد.{" "}
              <Link className="font-bold text-primary underline" to="/cart">
                مشاهدهٔ سبد خرید
              </Link>
            </>
          ) : (
            "به سقف تعداد این پلن یا ظرفیت سبد رسیده‌اید."
          ))}
      </p>
    </div>
  );
}
