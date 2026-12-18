import { z } from "zod";
import type { CartCoupon, CartOrderInput, CartQuote } from "./cart-contract";

export const couponCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/);
export const couponSchema = z
  .object({
    code: couponCodeSchema,
    kind: z.enum(["percent", "fixed"]),
    value: z.number().int().min(1).max(1_000_000_000),
    active: z.boolean(),
  })
  .strict()
  .refine((value) => value.kind !== "percent" || value.value <= 99);

const itemSchema = z
  .object({
    slug: z.string().min(1).max(100),
    variantId: z.string().min(1).max(100).optional(),
    quantity: z.number().int().min(1).max(10),
  })
  .strict();

const quoteShape = {
  items: z.array(itemSchema).min(1).max(20),
  couponCode: couponCodeSchema.optional(),
};

export const quoteSchema = z.object(quoteShape).strict();

const latinDigits = (input: string) =>
  input.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit.charCodeAt(0) >= 1776 ? 1776 : 1632)),
  );

const hasUnsafeControls = (value: string) =>
  [...value].some((char) => {
    const code = char.charCodeAt(0);
    return (
      code < 32 ||
      code === 127 ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2066 && code <= 0x2069)
    );
  });

export const orderSchema = z
  .object({
    ...quoteShape,
    customerName: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .refine((value) => /\p{L}/u.test(value) && !hasUnsafeControls(value)),
    customerPhone: z
      .string()
      .trim()
      .max(30)
      .transform((value) =>
        latinDigits(value)
          .replace(/[ -]/g, "")
          .replace(/^(?:\+98|0098)/, "0"),
      )
      .pipe(z.string().regex(/^09\d{9}$/)),
    customerEmail: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((value) => value.toLowerCase()),
    notes: z
      .string()
      .trim()
      .max(500)
      .refine((value) => !hasUnsafeControls(value))
      .optional(),
    expectedTotalToman: z.number().int().positive().max(20_000_000_000),
    idempotencyKey: z
      .string()
      .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
  })
  .strict();

export type CartCatalog = ReadonlyArray<{
  slug: string;
  name: string;
  price: number;
  inStock?: boolean | undefined;
  variants?:
    | ReadonlyArray<{
        id: string;
        option1: string;
        option2?: string | undefined;
        price: number;
        inStock?: boolean | undefined;
      }>
    | undefined;
}>;

export class CartError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function priceCart(
  input: z.infer<typeof quoteSchema>,
  approved: CartCatalog,
  storefront: CartCatalog,
  coupon?: CartCoupon,
): CartQuote {
  const seen = new Set<string>();
  const lineItems = input.items.map(({ slug, variantId, quantity }) => {
    const key = JSON.stringify([slug, variantId]);
    if (seen.has(key)) throw new CartError(400, "پلن تکراری را در یک ردیف وارد کنید.");
    seen.add(key);
    const product = approved.find((item) => item.slug === slug);
    const liveProduct = storefront.find((item) => item.slug === slug);
    if (!product || !liveProduct || product.inStock === false || liveProduct.inStock === false) {
      throw new CartError(409, "این محصول فعلاً قابل سفارش نیست.");
    }

    const variant = product.variants?.find((item) => item.id === variantId);
    const liveVariant = liveProduct.variants?.find((item) => item.id === variantId);
    const hasVariants = Boolean(product.variants?.length || liveProduct.variants?.length);
    if (
      hasVariants &&
      (!variant || !liveVariant || variant.inStock === false || liveVariant.inStock === false)
    ) {
      throw new CartError(409, "پلن انتخابی فعلاً قابل سفارش نیست.");
    }
    if (!hasVariants && variantId !== undefined)
      throw new CartError(400, "پلن انتخابی معتبر نیست.");

    const unitPriceToman = variant?.price ?? product.price;
    if (
      !Number.isSafeInteger(unitPriceToman) ||
      unitPriceToman < 1 ||
      unitPriceToman !== (liveVariant?.price ?? liveProduct.price) ||
      product.name !== liveProduct.name ||
      variant?.option1 !== liveVariant?.option1 ||
      variant?.option2 !== liveVariant?.option2
    ) {
      throw new CartError(
        409,
        "قیمت یا مشخصات این پلن تغییر کرده است. قبل از واریز با پشتیبانی تماس بگیرید.",
      );
    }
    return {
      slug,
      ...(variantId ? { variantId } : {}),
      name: product.name,
      quantity,
      ...(variant
        ? { variantLabel: [variant.option1, variant.option2].filter(Boolean).join(" / ") }
        : {}),
      unitPriceToman,
      lineTotalToman: unitPriceToman * quantity,
    };
  });

  const subtotalToman = lineItems.reduce((sum, line) => sum + line.lineTotalToman, 0);
  if (!Number.isSafeInteger(subtotalToman) || subtotalToman > 20_000_000_000) {
    throw new CartError(400, "مبلغ سفارش از سقف مجاز بالاتر است.");
  }
  if (input.couponCode && (!coupon || coupon.code !== input.couponCode || !coupon.active)) {
    throw new CartError(422, "کد تخفیف معتبر یا فعال نیست.");
  }
  const discountToman =
    !input.couponCode || !coupon
      ? 0
      : coupon.kind === "percent"
        ? Math.floor((subtotalToman * coupon.value) / 100)
        : coupon.value;
  if (discountToman >= subtotalToman) {
    throw new CartError(422, "مبلغ سفارش باید بیشتر از مبلغ این تخفیف باشد.");
  }
  return {
    lineItems,
    subtotalToman,
    discountToman,
    totalToman: subtotalToman - discountToman,
    ...(input.couponCode ? { couponCode: input.couponCode } : {}),
  };
}

export function renderCartInvoice(
  input: CartOrderInput,
  quote: CartQuote,
  orderNumber: string,
): string {
  const money = (amount: number) => `${amount.toLocaleString("fa-IR")} تومان`;
  return [
    `سفارش وایچ: ${orderNumber}`,
    ...quote.lineItems.map(
      (item) =>
        `• ${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ""} × ${item.quantity.toLocaleString("fa-IR")}: ${money(item.unitPriceToman)} برای هر واحد، جمع ${money(item.lineTotalToman)}`,
    ),
    `مبلغ قبل از تخفیف: ${money(quote.subtotalToman)}`,
    ...(quote.couponCode ? [`کد: ${quote.couponCode} | تخفیف: ${money(quote.discountToman)}`] : []),
    `مبلغ نهایی: ${money(quote.totalToman)}`,
    `نام: ${input.customerName}`,
    `شماره تماس: ${input.customerPhone}`,
    `ایمیل: ${input.customerEmail}`,
    ...(input.notes ? [`یادداشت: ${input.notes}`] : []),
  ].join("\n");
}
