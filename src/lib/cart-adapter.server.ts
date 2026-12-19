import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { CartCoupon, CartOrderInput, CartQuote } from "./cart-contract";
import {
  CartError,
  couponCodeSchema,
  couponSchema,
  orderSchema,
  priceCart,
  quoteSchema,
  renderCartInvoice,
  type CartCatalog,
} from "./cart-core.server";
import { approvedCartCatalog } from "./cart-catalog.server";
import { getLiveSiteConfigFn } from "./site-config.server";
import type { Database } from "../integrations/supabase/types";
import { liaraCartReady, productionLiaraCart, usesLiaraCartDisk } from "./cart-liara.server";

type OrderRow = Database["public"]["Tables"]["orders"]["Row"];
export type CartOrderRow = Pick<
  OrderRow,
  | "id"
  | "order_number"
  | "order_token"
  | "order_message"
  | "product_slug"
  | "product_name"
  | "amount"
  | "customer_name"
  | "customer_phone"
  | "customer_email"
  | "notes"
  | "status"
>;
export type PublicOrderRow = Pick<
  OrderRow,
  | "order_number"
  | "order_message"
  | "product_name"
  | "amount"
  | "customer_name"
  | "customer_phone"
  | "customer_email"
  | "status"
  | "created_at"
>;
type ShopDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Database["public"]["Tables"] & {
      cart_coupons: {
        Row: CartCoupon;
        Insert: CartCoupon;
        Update: Partial<CartCoupon>;
        Relationships: [];
      };
    };
    Functions: {
      save_vaich_cart_order: {
        Args: {
          proposed: CartOrderRow;
          expected_coupon_code: string | null;
          expected_coupon_kind: string | null;
          expected_coupon_value: number | null;
        };
        Returns: CartOrderRow;
      };
      list_vaich_cart_orders: { Args: Record<never, never>; Returns: PublicOrderRow[] };
    };
  };
};
const BOT = "https://t.me/vaich_new_receipt_bot";
const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
const INVALID = "اطلاعات واردشده معتبر نیست.";
const SERVER_ERROR = "سرویس سفارش موقتاً در دسترس نیست. پیش از واریز با پشتیبانی تماس بگیرید.";
type Mode = "quote" | "order" | "coupons" | "admin-orders";

export type CartRepository = {
  coupon(code: string): Promise<CartCoupon | undefined>;
  listCoupons(): Promise<CartCoupon[]>;
  createCoupon(coupon: CartCoupon): Promise<void>;
  updateCoupon(code: string, coupon: CartCoupon): Promise<void>;
  deleteCoupon(code: string): Promise<void>;
  insertOrExisting(order: CartOrderRow, coupon?: CartCoupon): Promise<CartOrderRow>;
  listOrders(): Promise<PublicOrderRow[]>;
};

const json = (body: object, status = 200) => Response.json(body, { status, headers: HEADERS });

async function readJson(request: Request) {
  if (
    !request.headers.get("content-type")?.toLowerCase().startsWith("application/json") ||
    !request.body
  ) {
    throw new CartError(415, INVALID);
  }
  const reader = request.body.getReader();
  const bytes = new Uint8Array(16_384);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.byteLength > bytes.byteLength) {
        await reader.cancel();
        throw new CartError(413, "اطلاعات سفارش بیش از اندازه است.");
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes.slice(0, length)),
    ) as unknown;
  } catch (error) {
    if (error instanceof CartError) throw error;
    throw new CartError(400, INVALID);
  } finally {
    reader.releaseLock();
  }
}

function sameOrigin(request: Request, origin: string) {
  const requestOrigin = request.headers.get("origin");
  return (
    request.headers.get("sec-fetch-site") !== "cross-site" &&
    (!requestOrigin || requestOrigin === origin)
  );
}

function requireAdmin(request: Request, secret: string | undefined) {
  if (
    !secret ||
    secret.length < 32 ||
    secret.length > 200 ||
    new Set(secret).size < 12 ||
    !/^[\x21-\x7e]+$/.test(secret)
  ) {
    throw new CartError(503, "دسترسی امن مدیریت تخفیف هنوز راه‌اندازی نشده است.");
  }
  const received = request.headers
    .get("authorization")
    ?.match(/^Bearer ([\x21-\x7e]{1,200})$/i)?.[1];
  // Fixed-length digests avoid comparing credential length.
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!received || !timingSafeEqual(hash(received), hash(secret))) {
    throw new CartError(401, "ورود مدیریت تخفیف لازم است.");
  }
}

function cartOrderRow(input: CartOrderInput, quote: CartQuote): CartOrderRow {
  const id = input.idempotencyKey.toLowerCase();
  const orderNumber = `VA-CART-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  return {
    id,
    order_number: orderNumber,
    order_token: randomBytes(16).toString("hex"),
    order_message: renderCartInvoice(input, quote, orderNumber),
    product_slug: quote.lineItems.length === 1 ? quote.lineItems[0]!.slug : null,
    product_name: quote.lineItems.length === 1 ? quote.lineItems[0]!.name : "سبد خرید وایچ",
    amount: quote.totalToman,
    customer_name: input.customerName,
    customer_phone: input.customerPhone,
    customer_email: input.customerEmail,
    notes: input.notes || null,
    status: "pending_receipt",
  };
}

export function makeCartHandler(options: {
  approvedCatalog: CartCatalog;
  readCatalog: () => Promise<CartCatalog>;
  repository: () => Promise<CartRepository>;
  siteOrigin: string;
  enabled: () => boolean;
  adminToken: () => string | undefined;
}) {
  // Coarse per-instance guard against runaway creation; platform WAF should provide per-client limits.
  let minute = 0;
  let orderRequests = 0;

  return async (mode: Mode, request: Request): Promise<Response> => {
    try {
      if (!sameOrigin(request, options.siteOrigin))
        throw new CartError(403, "نشانی درخواست معتبر نیست.");
      if (!options.enabled())
        throw new CartError(503, "خرید از سبد هنوز فعال نشده است. لطفاً از خرید تکی استفاده کنید.");

      if (mode === "admin-orders") {
        requireAdmin(request, options.adminToken());
        if (request.method !== "GET") return json({ success: false, message: INVALID }, 405);
        const orders = await (await options.repository()).listOrders();
        return json({
          success: true,
          orders: orders.map((o) => ({
            orderNumber: o.order_number,
            productName: o.product_name,
            amountToman: o.amount,
            customerName: o.customer_name,
            customerPhone: o.customer_phone,
            customerEmail: o.customer_email,
            status: o.status,
            createdAt: o.created_at,
            orderMessage: o.order_message,
          })),
        });
      }
      if (mode === "coupons") {
        requireAdmin(request, options.adminToken());
        const repository = await options.repository();
        if (request.method === "GET")
          return json({ success: true, coupons: await repository.listCoupons() });
        if (request.method === "POST") {
          await repository.createCoupon(couponSchema.parse(await readJson(request)));
          return json({ success: true }, 201);
        }
        const code = couponCodeSchema.parse(new URL(request.url).searchParams.get("code"));
        if (request.method === "DELETE") {
          await repository.deleteCoupon(code);
          return json({ success: true });
        }
        if (request.method !== "PUT") return json({ success: false, message: INVALID }, 405);
        await repository.updateCoupon(code, couponSchema.parse(await readJson(request)));
        return json({ success: true });
      }

      if (request.method !== "POST") return json({ success: false, message: INVALID }, 405);
      const body = await readJson(request);
      const orderData = mode === "order" ? orderSchema.parse(body) : null;
      const data = orderData ?? quoteSchema.parse(body);
      if (mode === "order") {
        const now = Math.floor(Date.now() / 60_000);
        if (minute !== now) {
          minute = now;
          orderRequests = 0;
        }
        if (++orderRequests > 45)
          throw new CartError(429, "درخواست‌های زیادی ثبت شده است. کمی بعد دوباره تلاش کنید.");
      }
      const coupon = data.couponCode
        ? await (await options.repository()).coupon(data.couponCode)
        : undefined;
      const quote = priceCart(data, options.approvedCatalog, await options.readCatalog(), coupon);
      if (!orderData) return json({ success: true, ...quote });

      if (orderData.expectedTotalToman !== quote.totalToman) {
        throw new CartError(
          409,
          "مبلغ سفارش تغییر کرده است. قبل از واریز مبلغ جدید را بررسی کنید.",
        );
      }
      const proposed = cartOrderRow(orderData, quote);
      const stored = await (await options.repository()).insertOrExisting(proposed, coupon);
      if (
        stored.id !== proposed.id ||
        stored.order_message !== proposed.order_message ||
        stored.amount !== proposed.amount ||
        stored.customer_email !== proposed.customer_email ||
        stored.customer_phone !== proposed.customer_phone ||
        stored.customer_name !== proposed.customer_name
      ) {
        throw new CartError(409, "شناسهٔ این درخواست پیش‌تر برای سفارش دیگری استفاده شده است.");
      }
      if (!/^[0-9a-f]{32}$/.test(stored.order_token)) throw new CartError(503, SERVER_ERROR);
      return json(
        {
          success: true,
          ...quote,
          orderNumber: stored.order_number,
          orderMessage: stored.order_message,
          telegramUrl: `${BOT}?start=${stored.order_token}`,
        },
        201,
      );
    } catch (error) {
      if (error instanceof CartError)
        return json({ success: false, message: error.message }, error.status);
      if (error instanceof z.ZodError) return json({ success: false, message: INVALID }, 400);
      // Do not log request data, credentials, coupon secrets or upstream response messages.
      return json({ success: false, message: SERVER_ERROR }, 503);
    }
  };
}

async function supabaseRepository(): Promise<CartRepository> {
  const { supabaseAdmin } = await import("../integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as SupabaseClient<ShopDatabase>;
  const couponFields = "code,kind,value,active";
  return {
    async coupon(code) {
      const { data, error } = await db
        .from("cart_coupons")
        .select(couponFields)
        .eq("code", code)
        .maybeSingle();
      if (error) throw error;
      return data ? couponSchema.parse(data) : undefined;
    },
    async listCoupons() {
      const { data, error } = await db
        .from("cart_coupons")
        .select(couponFields)
        .order("code")
        .limit(500);
      if (error) throw error;
      return couponSchema.array().parse(data);
    },
    async createCoupon(coupon) {
      const { error } = await db.from("cart_coupons").insert(coupon);
      if (error?.code === "23505") throw new CartError(409, "این کد تخفیف از قبل وجود دارد.");
      if (error) throw error;
    },
    async updateCoupon(code, coupon) {
      const { data, error } = await db
        .from("cart_coupons")
        .update(coupon)
        .eq("code", code)
        .select("code")
        .maybeSingle();
      if (error?.code === "23505") throw new CartError(409, "این کد تخفیف از قبل وجود دارد.");
      if (error) throw error;
      if (!data) throw new CartError(404, "این کد تخفیف پیدا نشد.");
    },
    async deleteCoupon(code) {
      const { error } = await db.from("cart_coupons").delete().eq("code", code);
      if (error) throw error;
    },
    async insertOrExisting(order, coupon) {
      const result = await db.rpc("save_vaich_cart_order", {
        proposed: order,
        expected_coupon_code: coupon?.code ?? null,
        expected_coupon_kind: coupon?.kind ?? null,
        expected_coupon_value: coupon?.value ?? null,
      });
      if (result.error?.code === "P0001" && result.error.message === "cart_coupon_changed") {
        throw new CartError(409, "شرایط کد تخفیف تغییر کرد. لطفاً مبلغ را دوباره بررسی کنید.");
      }
      if (result.error || !result.data) throw result.error ?? new Error("Missing order");
      return result.data;
    },
    async listOrders() {
      const result = await db.rpc("list_vaich_cart_orders", {});
      if (result.error || !result.data) throw result.error ?? new Error("Missing orders");
      return result.data;
    },
  };
}

export function cartEnabled() {
  return process.env["VAICH_CART_ENABLED"] === "true" && (!usesLiaraCartDisk() || liaraCartReady());
}

export const handleCartRequest = makeCartHandler({
  approvedCatalog: approvedCartCatalog,
  readCatalog: async () => (await getLiveSiteConfigFn()).products,
  repository: async () =>
    usesLiaraCartDisk() ? productionLiaraCart().repository : supabaseRepository(),
  siteOrigin: "https://vaich.ir",
  enabled: cartEnabled,
  adminToken: () => process.env["VAICH_CART_ADMIN_TOKEN"],
});
