import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  cartKey,
  clearQuotedCart,
  MAX_CART_QUANTITY,
  postCart,
  setCartQuantity,
  useCart,
  useCartAvailability,
  type CartOrder,
  type CartQuote,
} from "@/lib/cart-client";
import { CARD_HOLDER, CARD_NUMBER, CARD_NUMBER_GROUPED } from "@/lib/payment";
import { formatPrice, toPersianDigits } from "@/lib/products";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [{ title: "سبد خرید | وایچ" }, { name: "robots", content: "noindex, follow" }],
  }),
  component: CartPage,
});

const panel = "rounded-2xl border border-border/80 bg-card px-4 py-5 sm:px-6";
const field =
  "mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-primary";
const button =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-110 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary";
const outline =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-primary";
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "درخواست انجام نشد.";

function Summary({ quote }: { quote: CartQuote }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-2">
        <dt>جمع کالاها</dt>
        <dd>{formatPrice(quote.subtotalToman)}</dd>
      </div>
      <div className="flex justify-between gap-2">
        <dt>
          تخفیف
          {quote.couponCode ? (
            <>
              {" "}
              (<bdi>{quote.couponCode}</bdi>)
            </>
          ) : null}
        </dt>
        <dd>{formatPrice(quote.discountToman)}</dd>
      </div>
      <div className="flex justify-between gap-2 border-t border-border pt-3 font-black">
        <dt>مبلغ قابل پرداخت</dt>
        <dd>{formatPrice(quote.totalToman)}</dd>
      </div>
    </dl>
  );
}

function Invoice({ order }: { order: CartOrder }) {
  const [notice, setNotice] = useState("");
  const message =
    order.orderMessage ??
    [
      "فاکتور سفارش وایچ",
      `شمارهٔ سفارش: ${order.orderNumber}`,
      ...order.lineItems.map(
        (line) =>
          `• ${line.name}${line.variantLabel ? ` (${line.variantLabel})` : ""} × ${toPersianDigits(line.quantity)}: ${formatPrice(line.lineTotalToman)}`,
      ),
      `جمع کالاها: ${formatPrice(order.subtotalToman)}`,
      `تخفیف: ${formatPrice(order.discountToman)}`,
      `مبلغ قابل پرداخت: ${formatPrice(order.totalToman)}`,
    ].join("\n");
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(label);
    } catch {
      setNotice("کپی خودکار ممکن نبود. متن را انتخاب و دستی کپی کنید.");
    }
  };
  return (
    <section className={`${panel} space-y-5`} aria-labelledby="invoice-title">
      <div>
        <h2 id="invoice-title" className="text-lg font-black">
          سفارش ثبت شد، پرداخت هنوز تأیید نشده
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          شمارهٔ پیگیری: <bdi>{order.orderNumber}</bdi>
        </p>
      </div>
      <Summary quote={order} />
      {order.totalToman > 0 && (
        <div>
          <p className="mb-1 text-sm">
            مبلغ نهایی را به کارت زیر واریز کنید، سپس فاکتور و تصویر رسید را در ربات بفرستید.
          </p>
          <p className="text-sm font-bold">
            <bdi>{CARD_NUMBER_GROUPED}</bdi> · {CARD_HOLDER}
          </p>
          <button
            type="button"
            className={`${outline} mt-2`}
            onClick={() => void copy(CARD_NUMBER, "شمارهٔ کارت کپی شد.")}
          >
            کپی شمارهٔ کارت
          </button>
        </div>
      )}
      <pre
        className="whitespace-pre-wrap break-words rounded-xl bg-secondary/60 p-4 font-sans text-sm leading-7"
        aria-label="متن فاکتور"
      >
        {message}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={outline}
          onClick={() => void copy(message, "متن فاکتور کپی شد.")}
        >
          کپی متن فاکتور
        </button>
        {order.telegramUrl.startsWith("https://t.me/") && (
          <a className={button} href={order.telegramUrl} target="_blank" rel="noopener noreferrer">
            باز کردن ربات تلگرام
          </a>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {notice}
      </p>
    </section>
  );
}

function CartPage() {
  const items = useCart();
  const available = useCartAvailability();
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [revision, retryQuote] = useState(0);
  const [current, setCurrent] = useState<{ key: string; quote?: CartQuote; error?: string }>();
  const [order, setOrder] = useState<CartOrder>();
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const attempt = useRef<{ signature: string; key: string } | undefined>(undefined);
  const key = JSON.stringify([items, coupon, revision]);
  const quote = current?.key === key ? current.quote : undefined;
  const quoteError = current?.key === key ? current.error : undefined;

  useEffect(() => {
    if (!available || !items.length || order) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void postCart<CartQuote>(
        "/api/cart/quote",
        { items, ...(coupon ? { couponCode: coupon } : {}) },
        controller.signal,
      )
        .then((result) => {
          if (!controller.signal.aborted) setCurrent({ key, quote: result });
        })
        .catch((error) => {
          if (!controller.signal.aborted) setCurrent({ key, error: errorText(error) });
        });
    }, 140);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [available, items, coupon, key, order]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!quote || busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const fields = new FormData(event.currentTarget);
      const phone = String(fields.get("phone") ?? "")
        .trim()
        .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
        .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
        .replace(/[\s-]/g, "")
        .replace(/^(?:\+98|0098)/, "0");
      if (!/^09\d{9}$/.test(phone))
        throw new Error("شمارهٔ موبایل را به‌صورت ۰۹ و ۱۱ رقم وارد کنید.");
      const body = {
        items,
        ...(coupon ? { couponCode: coupon } : {}),
        customerName: String(fields.get("name") ?? "").trim(),
        customerPhone: phone,
        customerEmail: String(fields.get("email") ?? "").trim(),
        notes: String(fields.get("notes") ?? "").trim(),
        expectedTotalToman: quote.totalToman,
      };
      const signature = JSON.stringify(body);
      if (attempt.current?.signature !== signature)
        attempt.current = { signature, key: crypto.randomUUID() };
      const recorded = await postCart<CartOrder>("/api/cart/order", {
        ...body,
        idempotencyKey: attempt.current.key,
      });
      setOrder(recorded);
      clearQuotedCart(items);
      window.scrollTo({ top: 0 });
    } catch (error) {
      setSubmitError(errorText(error));
      retryQuote((x) => x + 1);
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 md:pb-12">
      <h1 className="mb-6 text-2xl font-black sm:text-3xl">سبد خرید وایچ</h1>
      {order ? (
        <Invoice order={order} />
      ) : available === null ? (
        <p role="status" className={panel}>
          در حال بررسی دسترسی به سبد خرید…
        </p>
      ) : !available ? (
        <section className={`${panel} space-y-3`}>
          <p>خرید از سبد فعلاً در دسترس نیست. از صفحهٔ محصول می‌توانید خرید تکی را ادامه دهید.</p>
          <Link to="/products" className={button}>
            رفتن به فروشگاه
          </Link>
        </section>
      ) : items.length === 0 ? (
        <section className={`${panel} grid justify-items-center gap-4 py-10`}>
          <ShoppingCart aria-hidden="true" size={30} className="text-primary" />
          <p className="text-sm text-muted-foreground">سبد خرید شما خالی است.</p>
          <Link to="/products" className={button}>
            بازگشت به فروشگاه
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <section className={panel} aria-labelledby="cart-items-heading">
              <h2 id="cart-items-heading" className="mb-3 text-lg font-black">
                کالاهای سبد
              </h2>
              <ul className="divide-y divide-border">
                {items.map((item) => {
                  const line = quote?.lineItems.find(
                    (candidate) => cartKey(candidate) === cartKey(item),
                  );
                  const label = line?.name ?? item.slug;
                  return (
                    <li
                      key={cartKey(item)}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to="/products/$slug"
                          params={{ slug: item.slug }}
                          className="break-words font-bold hover:text-primary"
                        >
                          <bdi>{label}</bdi>
                        </Link>
                        {line?.variantLabel && (
                          <p className="text-sm text-muted-foreground">{line.variantLabel}</p>
                        )}
                        {line && (
                          <p className="text-xs text-muted-foreground">
                            قیمت هر واحد: {formatPrice(line.unitPriceToman)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          aria-label={`کاهش تعداد ${label}`}
                          className={outline}
                          disabled={submitting || item.quantity <= 1}
                          onClick={() => setCartQuantity(item, item.quantity - 1)}
                        >
                          <Minus aria-hidden="true" size={14} />
                        </button>
                        <span
                          className="min-w-7 text-center text-sm"
                          aria-label={`تعداد: ${toPersianDigits(item.quantity)}`}
                        >
                          {toPersianDigits(item.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`افزایش تعداد ${label}`}
                          className={outline}
                          disabled={submitting || item.quantity >= MAX_CART_QUANTITY}
                          onClick={() => setCartQuantity(item, item.quantity + 1)}
                        >
                          <Plus aria-hidden="true" size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${label} از سبد`}
                          className={`${outline} mr-1`}
                          disabled={submitting}
                          onClick={() => setCartQuantity(item, 0)}
                        >
                          <Trash2 aria-hidden="true" size={15} />
                        </button>
                      </div>
                      {line && (
                        <p className="w-full text-sm font-bold sm:w-auto">
                          {formatPrice(line.lineTotalToman)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <form
              id="cart-order"
              className={`${panel} space-y-3`}
              aria-labelledby="cart-customer-heading"
              onSubmit={submit}
            >
              <h2 id="cart-customer-heading" className="text-lg font-black">
                اطلاعات سفارش
              </h2>
              <fieldset className="space-y-3" disabled={submitting}>
                <label className="block text-sm font-bold">
                  نام و نام خانوادگی
                  <input
                    className={field}
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={100}
                  />
                </label>
                <label className="block text-sm font-bold">
                  شمارهٔ موبایل
                  <input
                    className={field}
                    name="phone"
                    type="tel"
                    dir="ltr"
                    autoComplete="tel-national"
                    placeholder="09123456789"
                    required
                    maxLength={24}
                  />
                </label>
                <label className="block text-sm font-bold">
                  ایمیل
                  <input
                    className={field}
                    name="email"
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    required
                    maxLength={200}
                  />
                </label>
                <label className="block text-sm font-bold">
                  توضیحات سفارش (اختیاری)
                  <textarea className={field} name="notes" maxLength={500} rows={2} />
                </label>
              </fieldset>
              <p className="text-xs leading-6 text-muted-foreground">
                رمز عبور یا کد ورود را وارد نکنید. ثبت سفارش به معنی پرداخت نیست.
              </p>
              {submitError && (
                <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
                  {submitError}
                </p>
              )}
            </form>
          </div>
          <aside
            className={`${panel} space-y-5 md:sticky md:top-24`}
            aria-labelledby="cart-summary-heading"
          >
            <h2 id="cart-summary-heading" className="text-lg font-black">
              خلاصهٔ سفارش
            </h2>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setCoupon(couponInput.trim());
                retryQuote((x) => x + 1);
              }}
            >
              <label htmlFor="cart-coupon" className="text-sm font-bold">
                کد تخفیف
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="cart-coupon"
                  dir="ltr"
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value)}
                  maxLength={40}
                  className={`${field} mt-0 min-w-0`}
                  disabled={submitting}
                />
                <button
                  type="submit"
                  className={`${outline} shrink-0`}
                  disabled={submitting || !couponInput.trim()}
                >
                  اعمال کد
                </button>
              </div>
              {coupon && (
                <button
                  type="button"
                  className="mt-2 text-xs font-bold text-primary underline"
                  disabled={submitting}
                  onClick={() => {
                    setCoupon("");
                    setCouponInput("");
                  }}
                >
                  حذف کد
                </button>
              )}
            </form>
            {quote ? (
              <Summary quote={quote} />
            ) : quoteError ? (
              <div role="alert" className="space-y-2 text-sm">
                <p className="text-rose-700 dark:text-rose-300">{quoteError}</p>
                <button type="button" className={outline} onClick={() => retryQuote((x) => x + 1)}>
                  تلاش دوباره
                </button>
              </div>
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                در حال بررسی مبلغ و موجودی…
              </p>
            )}
            <button
              form="cart-order"
              type="submit"
              disabled={!quote || submitting}
              className={`${button} w-full max-md:hidden`}
            >
              {submitting ? "در حال ثبت…" : "ثبت سفارش و دریافت فاکتور"}
            </button>
          </aside>

          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2 border-t border-border bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg md:hidden">
            <div className="text-xs text-muted-foreground">
              مبلغ قابل پرداخت
              <strong className="block text-sm text-foreground">
                {quote ? formatPrice(quote.totalToman) : "—"}
              </strong>
            </div>
            <button
              form="cart-order"
              type="submit"
              disabled={!quote || submitting}
              className={button}
            >
              {submitting ? "در حال ثبت…" : "ثبت سفارش و دریافت فاکتور"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
